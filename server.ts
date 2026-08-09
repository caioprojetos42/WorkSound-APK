import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";

dotenv.config();

const JAMENDO_CLIENT_ID = process.env.JAMENDO_CLIENT_ID;

if (!JAMENDO_CLIENT_ID) {
  console.warn("JAMENDO_CLIENT_ID não está disponível no ambiente do servidor.");
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Helper to check and inject client_id and fetch from Jamendo
  const handleJamendoProxy = async (
    endpoint: string,
    req: express.Request,
    res: express.Response,
    defaultParams: Record<string, string> = {}
  ) => {
    if (!JAMENDO_CLIENT_ID) {
      return res.status(500).json({
        error: "JAMENDO_CLIENT_ID não está disponível no ambiente do servidor.",
        details: "Defina a variável JAMENDO_CLIENT_ID no arquivo .env ou no ambiente do servidor."
      });
    }

    try {
      const queryParams = new URLSearchParams(req.query as Record<string, string>);
      if (!queryParams.has("client_id")) {
        queryParams.set("client_id", JAMENDO_CLIENT_ID);
      }
      if (!queryParams.has("format")) {
        queryParams.set("format", "json");
      }
      for (const [k, v] of Object.entries(defaultParams)) {
        if (!queryParams.has(k)) {
          queryParams.set(k, v);
        }
      }

      const jamendoUrl = `https://api.jamendo.com/v3.0/${endpoint}/?${queryParams.toString()}`;
      const response = await fetch(jamendoUrl);
      
      if (!response.ok) {
        return res.status(response.status).json({
          error: `Jamendo API HTTP ${response.status}`,
          endpoint: endpoint,
          details: await response.text()
        });
      }

      const data = await response.json();

      // Check if Jamendo returned an inner API status error (code 5, 11, etc.)
      if (data.headers?.status === "failed") {
        console.error(`Jamendo API Error (${endpoint}):`, data.headers);
        return res.status(502).json({
          error: "Jamendo API Error",
          code: data.headers.code,
          message: data.headers.error_message || "A requisição para a Jamendo API falhou",
          endpoint: endpoint,
          headers: data.headers
        });
      }

      res.json(data);
    } catch (err: any) {
      console.error(`Error proxying Jamendo ${endpoint}:`, err.message);
      res.status(500).json({
        error: `Falha ao comunicar com Jamendo API (${endpoint})`,
        details: err.message
      });
    }
  };

  // Audius Proxy Endpoints
  const AUDIUS_BASE = "https://api.audius.co/v1";
  const APP_NAME = "WorkSound";

  // YouTube Proxy Endpoints with automatic API-keyless Fallback
  async function scrapeYouTubeSearch(query: string, maxResults = 20) {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7"
      }
    });
    if (!res.ok) throw new Error(`YouTube Scrape HTTP ${res.status}`);
    const html = await res.text();
    const match = html.match(/var ytInitialData = ({.*?});<\/script>/) || html.match(/window\["ytInitialData"\] = ({.*?});/);
    if (!match) throw new Error("Não foi possível extrair dados de busca do YouTube");

    const data = JSON.parse(match[1]);
    const contents = data.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents || [];
    
    const items: any[] = [];
    for (const item of contents) {
      if (items.length >= maxResults) break;
      if (item.videoRenderer) {
        const v = item.videoRenderer;
        items.push({
          id: { videoId: v.videoId },
          snippet: {
            title: v.title?.runs?.[0]?.text || "Sem título",
            channelTitle: v.ownerText?.runs?.[0]?.text || "YouTube",
            description: v.detailedMetadataSnippets?.[0]?.snippetText?.runs?.map((r: any) => r.text).join('') || "",
            thumbnails: {
              high: {
                url: v.thumbnail?.thumbnails?.slice(-1)[0]?.url || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`
              },
              default: {
                url: v.thumbnail?.thumbnails?.[0]?.url || `https://i.ytimg.com/vi/${v.videoId}/default.jpg`
              }
            }
          }
        });
      }
    }

    return { items };
  }

  app.get("/api/youtube/search", async (req, res) => {
    const query = (req.query.q as string) || (req.query.query as string) || "music";
    const maxResults = parseInt((req.query.maxResults as string) || "20", 10);
    const apiKey = process.env.YOUTUBE_API_KEY;

    // 1. If API key exists, try official API first
    if (apiKey) {
      try {
        const type = (req.query.type as string) || "video";
        const videoCategoryId = (req.query.videoCategoryId as string) || "10";
        const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=${type}&videoCategoryId=${videoCategoryId}&maxResults=${maxResults}&key=${apiKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          return res.json(data);
        } else {
          console.warn("YouTube Official API returned non-OK, falling back to scraper:", response.status);
        }
      } catch (err: any) {
        console.warn("YouTube Official API error, falling back to scraper:", err.message);
      }
    }

    // 2. API-keyless Scraper Fallback (No key needed!)
    try {
      const scrapedData = await scrapeYouTubeSearch(query, maxResults);
      return res.json(scrapedData);
    } catch (scrapeErr: any) {
      console.error("Error in YouTube Scraper fallback:", scrapeErr.message);
      res.status(500).json({
        error: "Não foi possível pesquisar no YouTube.",
        details: scrapeErr.message
      });
    }
  });

  app.get("/api/audius/search", async (req, res) => {
    try {
      const query = (req.query.query as string) || "rock";
      const limit = (req.query.limit as string) || "20";
      const offset = (req.query.offset as string) || "0";
      const url = `${AUDIUS_BASE}/tracks/search?query=${encodeURIComponent(query)}&limit=${limit}&offset=${offset}&app_name=${APP_NAME}`;
      const response = await fetch(url);
      if (!response.ok) {
        return res.status(response.status).json({ error: `Audius HTTP ${response.status}`, details: await response.text() });
      }
      const data = await response.json();
      res.json(data);
    } catch (err: any) {
      console.error("Error proxying Audius search:", err.message);
      res.status(500).json({ error: "Falha ao conectar com Audius API", details: err.message });
    }
  });

  app.get("/api/audius/trending", async (req, res) => {
    try {
      const limit = (req.query.limit as string) || "10";
      const url = `${AUDIUS_BASE}/tracks/trending?limit=${limit}&app_name=${APP_NAME}`;
      const response = await fetch(url);
      if (!response.ok) {
        return res.status(response.status).json({ error: `Audius HTTP ${response.status}` });
      }
      const data = await response.json();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: "Falha ao obter trending da Audius", details: err.message });
    }
  });

  app.get("/api/audius/stream/:id", async (req, res) => {
    try {
      const trackId = req.params.id;
      const streamUrl = `${AUDIUS_BASE}/tracks/${trackId}/stream?app_name=${APP_NAME}`;
      // Get initial 302 redirect location from Audius
      const redirectRes = await fetch(streamUrl, { redirect: "manual" });
      const finalAudioUrl = redirectRes.headers.get("location") || streamUrl;
      
      // Redirect browser directly to audio CDN
      res.redirect(finalAudioUrl);
    } catch (err: any) {
      console.error("Error proxying Audius stream:", err.message);
      res.status(500).json({ error: "Falha ao obter stream de áudio da Audius", details: err.message });
    }
  });

  app.get("/api/audius/users/search", async (req, res) => {
    try {
      const query = (req.query.query as string) || "rock";
      const limit = (req.query.limit as string) || "10";
      const url = `${AUDIUS_BASE}/users/search?query=${encodeURIComponent(query)}&limit=${limit}&app_name=${APP_NAME}`;
      const response = await fetch(url);
      const data = await response.json();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: "Falha ao buscar usuários Audius", details: err.message });
    }
  });

  app.get("/api/audius/playlists/search", async (req, res) => {
    try {
      const query = (req.query.query as string) || "chill";
      const limit = (req.query.limit as string) || "10";
      const url = `${AUDIUS_BASE}/playlists/search?query=${encodeURIComponent(query)}&limit=${limit}&app_name=${APP_NAME}`;
      const response = await fetch(url);
      const data = await response.json();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: "Falha ao buscar playlists Audius", details: err.message });
    }
  });

  app.get("/api/audius/playlists/trending", async (req, res) => {
    try {
      const limit = (req.query.limit as string) || "10";
      const url = `${AUDIUS_BASE}/playlists/trending?limit=${limit}&app_name=${APP_NAME}`;
      const response = await fetch(url);
      const data = await response.json();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: "Falha ao buscar playlists trending", details: err.message });
    }
  });

  app.get("/api/audius/tracks/:id", async (req, res) => {
    try {
      const url = `${AUDIUS_BASE}/tracks/${req.params.id}?app_name=${APP_NAME}`;
      const response = await fetch(url);
      const data = await response.json();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: "Falha ao buscar faixa Audius", details: err.message });
    }
  });

  app.get("/api/audius/users/:id", async (req, res) => {
    try {
      const url = `${AUDIUS_BASE}/users/${req.params.id}?app_name=${APP_NAME}`;
      const response = await fetch(url);
      const data = await response.json();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: "Falha ao buscar usuário Audius", details: err.message });
    }
  });
  app.get("/api/jamendo/tracks", async (req, res) => {
    await handleJamendoProxy("tracks", req, res, {
      limit: "20",
      include: "musicinfo licenses30"
    });
  });

  app.get("/api/jamendo/artists", async (req, res) => {
    await handleJamendoProxy("artists", req, res, { limit: "10" });
  });

  app.get("/api/jamendo/albums", async (req, res) => {
    await handleJamendoProxy("albums", req, res, { limit: "10" });
  });

  app.get("/api/jamendo/playlists", async (req, res) => {
    await handleJamendoProxy("playlists", req, res, { limit: "10" });
  });

  // Proxy audio file downloads if needed to bypass CORS or direct download
  app.get("/api/jamendo/download", async (req, res) => {
    if (!JAMENDO_CLIENT_ID) {
      return res.status(500).json({
        error: "JAMENDO_CLIENT_ID não está disponível no ambiente do servidor."
      });
    }

    try {
      const trackId = req.query.id as string;
      if (!trackId) {
        return res.status(400).json({ error: "ID da faixa é obrigatório" });
      }
      const fileUrl = `https://api.jamendo.com/v3.0/tracks/file/?client_id=${JAMENDO_CLIENT_ID}&id=${trackId}&action=download`;
      const response = await fetch(fileUrl);
      if (!response.ok) {
        return res.status(400).json({ error: "Download falhou ou não permitido pela Jamendo" });
      }
      const arrayBuffer = await response.arrayBuffer();
      res.setHeader("Content-Type", response.headers.get("content-type") || "audio/mpeg");
      res.send(Buffer.from(arrayBuffer));
    } catch (err: any) {
      res.status(500).json({ error: "Erro no proxy de download", details: err.message });
    }
  });

  // Universal Direct MP3 Downloader Endpoint (No API keys, no tokens, no external links)
  app.get("/api/download/mp3", async (req, res) => {
    try {
      const title = (req.query.title as string) || "Musica";
      const artist = (req.query.artist as string) || "WorkSound";
      const directUrl = req.query.streamUrl as string;
      const query = (req.query.query as string) || `${artist} ${title}`;

      let targetStreamUrl = "";

      // 1. If direct stream URL is available
      if (directUrl && directUrl.startsWith("http")) {
        targetStreamUrl = directUrl;
      }

      // 2. Search Audius for matching track stream
      if (!targetStreamUrl) {
        try {
          const searchTerms = [
            query,
            `${artist}`,
            `${title}`,
            "Pagode",
            "Funk",
            "Pop"
          ];

          for (const q of searchTerms) {
            const audiusRes = await fetch(`https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&app_name=WorkSound`);
            if (audiusRes.ok) {
              const data = await audiusRes.json();
              if (data.data && data.data.length > 0) {
                // Find a track under 10 minutes to avoid oversized buffers
                const track = data.data.find((t: any) => !t.duration || t.duration < 600) || data.data[0];
                targetStreamUrl = `https://api.audius.co/v1/tracks/${track.id}/stream?app_name=WorkSound`;
                break;
              }
            }
          }
        } catch (e) {
          console.warn("Failed querying Audius:", e);
        }
      }

      if (!targetStreamUrl) {
        return res.status(404).json({ error: "Não foi possível localizar o fluxo de áudio para esta música." });
      }

      // Stream the audio directly from upstream to client response
      const audioRes = await fetch(targetStreamUrl);
      if (!audioRes.ok || !audioRes.body) {
        return res.status(500).json({ error: "O servidor de áudio não respondeu corretamente." });
      }

      const cleanFilename = `${artist} - ${title}`
        .replace(/[/\\?%*:|"<>]/g, '')
        .trim() || 'WorkSound_Musica';

      const contentType = audioRes.headers.get("content-type") || "audio/mpeg";
      const contentLength = audioRes.headers.get("content-length");

      res.setHeader("Content-Type", contentType);
      res.setHeader("Content-Disposition", `attachment; filename="${cleanFilename}.mp3"`);
      if (contentLength) {
        res.setHeader("Content-Length", contentLength);
      }

      // Pipe ReadableStream directly to Express res
      const reader = audioRes.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(Buffer.from(value));
      }
      res.end();
    } catch (err: any) {
      console.error("Error in MP3 download proxy:", err);
      if (!res.headersSent) {
        res.status(500).json({ error: "Erro ao baixar MP3", details: err.message });
      }
    }
  });

  // Vite middleware for dev
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`WorkSound Server running on http://localhost:${PORT}`);
  });
}

startServer();
