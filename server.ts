import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import ytdl from "@distube/ytdl-core";
import { tenantStore } from "./server/tenantStore";

dotenv.config();

const JAMENDO_CLIENT_ID = process.env.JAMENDO_CLIENT_ID;

if (!JAMENDO_CLIENT_ID) {
  console.warn("JAMENDO_CLIENT_ID não está disponível no ambiente do servidor.");
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // ----------------------------------------------------
  // MULTI-TENANT AUTHENTICATION & WORKSPACE API ROUTES
  // ----------------------------------------------------
  app.post("/api/auth/login", (req, res) => {
    try {
      const { email, identifier, username, whatsapp, password, tenantCode } = req.body;
      const targetId = identifier || email || username || whatsapp;
      if (!targetId && !tenantCode) {
        return res.status(400).json({ error: "Informe seu Nome de Usuário, WhatsApp, E-mail ou Código do Workspace." });
      }
      const userProfile = tenantStore.login(targetId || "", password, tenantCode);
      if (!userProfile) {
        return res.status(401).json({ error: "Credenciais inválidas." });
      }
      res.json(userProfile);
    } catch (err: any) {
      console.error("Auth login error:", err);
      res.status(500).json({ error: err.message || "Erro no processo de login" });
    }
  });

  app.post("/api/auth/register", (req, res) => {
    try {
      const { name, username, whatsapp, email, password, workspaceName } = req.body;
      const displayName = name || username;
      if (!displayName && !whatsapp && !email) {
        return res.status(400).json({ error: "Informe seu Nome de Usuário e WhatsApp." });
      }
      const userProfile = tenantStore.register(
        displayName || 'Usuário',
        email,
        password,
        workspaceName,
        username,
        whatsapp
      );
      res.status(201).json(userProfile);
    } catch (err: any) {
      console.error("Auth register error:", err);
      res.status(500).json({ error: err.message || "Erro ao registrar usuário" });
    }
  });

  app.get("/api/auth/me", (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-lucas";
      const userProfile = tenantStore.getUserProfile(userId);
      if (!userProfile) {
        return res.status(404).json({ error: "Usuário não encontrado" });
      }
      res.json(userProfile);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/auth/switch-tenant", (req, res) => {
    try {
      const { userId, tenantId } = req.body;
      if (!userId || !tenantId) {
        return res.status(400).json({ error: "userId e tenantId são obrigatórios" });
      }
      const updatedProfile = tenantStore.switchTenant(userId, tenantId);
      res.json(updatedProfile);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post("/api/tenants", (req, res) => {
    try {
      const { userId, name, description, brandColor, plan } = req.body;
      if (!userId || !name) {
        return res.status(400).json({ error: "userId e name do workspace são obrigatórios" });
      }
      const updatedProfile = tenantStore.createTenant(userId, { name, description, brandColor, plan });
      res.status(201).json(updatedProfile);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post("/api/tenants/join", (req, res) => {
    try {
      const { userId, code } = req.body;
      if (!userId || !code) {
        return res.status(400).json({ error: "userId e código do tenant são obrigatórios" });
      }
      const updatedProfile = tenantStore.joinTenantByCode(userId, code);
      res.json(updatedProfile);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.get("/api/tenants/:id/members", (req, res) => {
    try {
      const members = tenantStore.getTenantMembers(req.params.id);
      res.json(members);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/tenants/:id/members/invite", (req, res) => {
    try {
      const { email, role } = req.body;
      if (!email) {
        return res.status(400).json({ error: "E-mail para convite é obrigatório" });
      }
      const member = tenantStore.inviteMember(req.params.id, email, role);
      res.status(201).json(member);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.put("/api/tenants/:id/members/:memberId", (req, res) => {
    try {
      const { role } = req.body;
      const updated = tenantStore.updateMemberRole(req.params.id, req.params.memberId, role);
      res.json(updated);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.delete("/api/tenants/:id/members/:memberId", (req, res) => {
    try {
      const result = tenantStore.removeMember(req.params.id, req.params.memberId);
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.get("/api/tenants/:id/activity", (req, res) => {
    try {
      const activities = tenantStore.getTenantActivity(req.params.id);
      res.json(activities);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/tenants/:id/activity", (req, res) => {
    try {
      const { userId, userName, userAvatar, action, details } = req.body;
      const act = tenantStore.logActivity(
        req.params.id,
        userId || "user-anon",
        userName || "Colaborador",
        userAvatar || "",
        action || "played_track",
        details || ""
      );
      res.status(201).json(act);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put("/api/tenants/:id/settings", (req, res) => {
    try {
      const { settings, branding } = req.body;
      const updated = tenantStore.updateTenantSettings(req.params.id, settings, branding);
      res.json(updated);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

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

  // Helper to extract YouTube Video ID from ID string or URL
  function extractYouTubeVideoId(input: string): string | null {
    if (!input) return null;
    const clean = input.trim();
    if (clean.startsWith("yt_")) {
      return clean.replace(/^yt_/, "");
    }
    const urlMatch = clean.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/);
    if (urlMatch && urlMatch[1]) {
      return urlMatch[1];
    }
    if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) {
      return clean;
    }
    return null;
  }

  // Helper to fetch direct audio stream from YouTube using multiple fallback strategies
  async function streamYouTubeAudio(videoId: string, quality: string = "3k"): Promise<{ stream?: any; url?: string; contentType?: string }> {
    // Strategy 1: @distube/ytdl-core
    try {
      const isLow = quality === "1k";
      const info = await ytdl.getInfo(videoId);
      const audioFormats = ytdl.filterFormats(info.formats, "audioonly");
      if (audioFormats.length > 0) {
        const sorted = audioFormats.sort((a, b) => (b.audioBitrate || 0) - (a.audioBitrate || 0));
        const format = isLow ? sorted[sorted.length - 1] : sorted[0];
        if (format && format.url) {
          const ytdlStream = ytdl.downloadFromInfo(info, {
            format,
            highWaterMark: 1 << 25
          });
          return { stream: ytdlStream, contentType: format.mimeType || "audio/mp4" };
        }
      }
    } catch (ytdlErr: any) {
      console.warn("ytdl-core failed for video " + videoId + ":", ytdlErr.message);
    }

    // Strategy 2: Invidious Public Instances
    const invidiousInstances = [
      "https://vid.puffyan.us",
      "https://invidious.nerdvpn.de",
      "https://inv.nadeko.net",
      "https://invidious.jing.rocks",
      "https://yt.drgnz.club"
    ];

    for (const inst of invidiousInstances) {
      try {
        const invRes = await fetch(`${inst}/api/v1/videos/${videoId}?fields=formatStreams,adaptiveFormats`, {
          signal: AbortSignal.timeout(4000)
        });
        if (invRes.ok) {
          const invData = await invRes.json();
          const audioStreams = (invData.adaptiveFormats || []).filter((f: any) =>
            f.type && (f.type.startsWith("audio/") || f.container === "m4a" || f.container === "webm")
          );
          if (audioStreams.length > 0) {
            const sorted = audioStreams.sort((a: any, b: any) => (parseInt(b.bitrate || "0", 10)) - (parseInt(a.bitrate || "0", 10)));
            const chosen = sorted[0];
            if (chosen && chosen.url) {
              return { url: chosen.url, contentType: chosen.type || "audio/mp4" };
            }
          }
        }
      } catch (e) {
        // try next instance
      }
    }

    // Strategy 3: Piped Instances
    const pipedInstances = [
      "https://pipedapi.kavin.rocks",
      "https://api.piped.privacydev.net",
      "https://pipedapi.tokhmi.xyz"
    ];

    for (const piped of pipedInstances) {
      try {
        const pRes = await fetch(`${piped}/streams/${videoId}`, {
          signal: AbortSignal.timeout(4000)
        });
        if (pRes.ok) {
          const pData = await pRes.json();
          const audioStreams = pData.audioStreams || [];
          if (audioStreams.length > 0) {
            const sorted = audioStreams.sort((a: any, b: any) => (b.bitrate || 0) - (a.bitrate || 0));
            const chosen = sorted[0];
            if (chosen && chosen.url) {
              return { url: chosen.url, contentType: chosen.mimeType || "audio/webm" };
            }
          }
        }
      } catch (e) {
        // try next
      }
    }

    throw new Error(`Não foi possível obter o áudio real do vídeo do YouTube (${videoId}).`);
  }

  // Universal Direct MP3 Downloader Endpoint
  app.get("/api/download/mp3", async (req, res) => {
    try {
      const title = (req.query.title as string) || "Musica";
      const artist = (req.query.artist as string) || "WorkSound";
      const directUrl = (req.query.streamUrl as string) || (req.query.audio as string) || "";
      const rawVideoId = (req.query.videoId as string) || (req.query.id as string) || "";
      const query = (req.query.query as string) || `${artist} ${title}`;
      const quality = (req.query.quality as string) || "3k";

      const cleanFilename = `${artist} - ${title}`
        .replace(/[/\\?%*:|"<>]/g, '')
        .trim() || 'WorkSound_Musica';

      let videoId = extractYouTubeVideoId(rawVideoId);
      if (!videoId && directUrl) {
        videoId = extractYouTubeVideoId(directUrl);
      }

      // 1. If we have a YouTube Video ID, download audio directly from YouTube
      if (videoId) {
        try {
          const ytResult = await streamYouTubeAudio(videoId, quality);

          if (ytResult.stream) {
            res.setHeader("Content-Type", ytResult.contentType || "audio/mpeg");
            res.setHeader("Content-Disposition", `attachment; filename="${cleanFilename}.mp3"`);
            ytResult.stream.pipe(res);
            return;
          }

          if (ytResult.url) {
            const audioStreamRes = await fetch(ytResult.url);
            if (audioStreamRes.ok && audioStreamRes.body) {
              res.setHeader("Content-Type", ytResult.contentType || audioStreamRes.headers.get("content-type") || "audio/mpeg");
              res.setHeader("Content-Disposition", `attachment; filename="${cleanFilename}.mp3"`);
              const reader = audioStreamRes.body.getReader();
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                res.write(Buffer.from(value));
              }
              res.end();
              return;
            }
          }
        } catch (ytErr: any) {
          console.warn("YouTube audio extraction failed:", ytErr.message);
        }
      }

      // 2. If direct HTTP audio stream URL is available (e.g. Audius stream or Jamendo)
      if (directUrl && directUrl.startsWith("http") && !directUrl.includes("youtube.com") && !directUrl.includes("youtu.be")) {
        const audioRes = await fetch(directUrl);
        if (audioRes.ok && audioRes.body) {
          res.setHeader("Content-Type", audioRes.headers.get("content-type") || "audio/mpeg");
          res.setHeader("Content-Disposition", `attachment; filename="${cleanFilename}.mp3"`);
          const reader = audioRes.body.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            res.write(Buffer.from(value));
          }
          res.end();
          return;
        }
      }

      // 3. If query given, search YouTube to find the exact YouTube video ID and stream that
      if (query) {
        try {
          const ytSearch = await scrapeYouTubeSearch(query, 3);
          if (ytSearch.items && ytSearch.items.length > 0) {
            const topId = ytSearch.items[0].id?.videoId;
            if (topId) {
              const ytResult = await streamYouTubeAudio(topId, quality);
              if (ytResult.stream) {
                res.setHeader("Content-Type", ytResult.contentType || "audio/mpeg");
                res.setHeader("Content-Disposition", `attachment; filename="${cleanFilename}.mp3"`);
                ytResult.stream.pipe(res);
                return;
              }
              if (ytResult.url) {
                const audioStreamRes = await fetch(ytResult.url);
                if (audioStreamRes.ok && audioStreamRes.body) {
                  res.setHeader("Content-Type", ytResult.contentType || audioStreamRes.headers.get("content-type") || "audio/mpeg");
                  res.setHeader("Content-Disposition", `attachment; filename="${cleanFilename}.mp3"`);
                  const reader = audioStreamRes.body.getReader();
                  while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    res.write(Buffer.from(value));
                  }
                  res.end();
                  return;
                }
              }
            }
          }
        } catch (ytSearchErr: any) {
          console.warn("YouTube search & stream failed:", ytSearchErr.message);
        }
      }

      // 4. Exact match in Audius for the track
      try {
        const audiusRes = await fetch(`https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(`${artist} ${title}`)}&app_name=WorkSound`);
        if (audiusRes.ok) {
          const data = await audiusRes.json();
          if (data.data && data.data.length > 0) {
            const exactTrack = data.data.find((t: any) =>
              t.title?.toLowerCase().includes(title.toLowerCase()) ||
              t.user?.name?.toLowerCase().includes(artist.toLowerCase())
            );
            if (exactTrack) {
              const audiusStream = await fetch(`https://api.audius.co/v1/tracks/${exactTrack.id}/stream?app_name=WorkSound`);
              if (audiusStream.ok && audiusStream.body) {
                res.setHeader("Content-Type", "audio/mpeg");
                res.setHeader("Content-Disposition", `attachment; filename="${cleanFilename}.mp3"`);
                const reader = audiusStream.body.getReader();
                while (true) {
                  const { done, value } = await reader.read();
                  if (done) break;
                  res.write(Buffer.from(value));
                }
                res.end();
                return;
              }
            }
          }
        }
      } catch (audiusErr: any) {
        console.warn("Audius exact match failed:", audiusErr.message);
      }

      // 5. If everything fails, NEVER substitute with random AI/synth track. Return honest error.
      return res.status(404).json({
        error: "Não foi possível baixar o áudio original desta música.",
        details: "Tente outra faixa da lista ou importe o arquivo de áudio diretamente do seu dispositivo."
      });

    } catch (err: any) {
      console.error("Error in MP3 download proxy:", err);
      if (!res.headersSent) {
        res.status(500).json({ error: "Erro ao processar download do áudio", details: err.message });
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
