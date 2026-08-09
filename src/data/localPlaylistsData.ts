import { Track } from '../types/music';

export interface CuratedArtist {
  id: string;
  name: string;
  genreId: string;
  bio?: string;
  image: string;
  tracks: Track[];
}

export interface CuratedGenre {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  bgGradient: string;
  artists: CuratedArtist[];
}

export const CURATED_GENRES: CuratedGenre[] = [
  {
    id: 'funk',
    name: 'Funk Brasil',
    description: 'Os maiores hits do Funk Paulista, Carioca e Mandelão',
    icon: 'graphic_eq',
    color: '#ec4899',
    bgGradient: 'from-pink-600 via-rose-600 to-purple-900',
    artists: [
      {
        id: 'artist_mc_ryan',
        name: 'MC Ryan SP',
        genreId: 'funk',
        bio: 'O Tubarão do Funk Paulista com bilhões de execuções nas plataformas.',
        image: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
        tracks: [
          {
            id: 'yt_kP9q88d-7x4',
            name: "Let's Go 4",
            artist_id: 'artist_mc_ryan',
            artist_name: 'MC Ryan SP ft. MC IG, MC PH',
            album_name: 'Funk Hits 2024',
            image: 'https://i.ytimg.com/vi/kP9q88d-7x4/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=kP9q88d-7x4',
            audiodownload_allowed: false,
            duration: 250,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: 'kP9q88d-7x4'
          },
          {
            id: 'yt_qL591-IeC_8',
            name: 'Casei Com a Putaria',
            artist_id: 'artist_mc_ryan',
            artist_name: 'MC Ryan SP & MC Paiva',
            album_name: 'Casei Com a Putaria',
            image: 'https://i.ytimg.com/vi/qL591-IeC_8/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=qL591-IeC_8',
            audiodownload_allowed: false,
            duration: 210,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: 'qL591-IeC_8'
          },
          {
            id: 'yt_5xJ7h3n_1fM',
            name: 'Felina',
            artist_id: 'artist_mc_ryan',
            artist_name: 'MC Ryan SP ft. WIU',
            album_name: 'Single',
            image: 'https://i.ytimg.com/vi/5xJ7h3n_1fM/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=5xJ7h3n_1fM',
            audiodownload_allowed: false,
            duration: 195,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '5xJ7h3n_1fM'
          }
        ]
      },
      {
        id: 'artist_mc_daniel',
        name: 'MC Daniel',
        genreId: 'funk',
        bio: 'O Falcão do Funk, ícone do Funk ostentação e pop urban.',
        image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&auto=format&fit=crop&q=80',
        tracks: [
          {
            id: 'yt_8t616n8j12A',
            name: 'Tubarão Te Amo',
            artist_id: 'artist_mc_daniel',
            artist_name: 'MC Daniel & DJ LK da Trindade',
            album_name: 'Hit do Tik Tok',
            image: 'https://i.ytimg.com/vi/8t616n8j12A/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=8t616n8j12A',
            audiodownload_allowed: false,
            duration: 180,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '8t616n8j12A'
          },
          {
            id: 'yt_l1H8nJ7b9vA',
            name: 'Dentro da Hilux',
            artist_id: 'artist_mc_daniel',
            artist_name: 'MC Daniel ft. Luan Pereira & MC Ryan SP',
            album_name: 'Single 2023',
            image: 'https://i.ytimg.com/vi/l1H8nJ7b9vA/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=l1H8nJ7b9vA',
            audiodownload_allowed: false,
            duration: 205,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: 'l1H8nJ7b9vA'
          }
        ]
      },
      {
        id: 'artist_ludmilla',
        name: 'Ludmilla',
        genreId: 'funk',
        bio: 'Uma das maiores vozes do Brasil transitando entre Funk Carioca e Pop.',
        image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
        tracks: [
          {
            id: 'yt_q-0gB18X93w',
            name: 'Maldivas (Numanice)',
            artist_id: 'artist_ludmilla',
            artist_name: 'Ludmilla',
            album_name: 'Numanice #2',
            image: 'https://i.ytimg.com/vi/q-0gB18X93w/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=q-0gB18X93w',
            audiodownload_allowed: false,
            duration: 220,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: 'q-0gB18X93w'
          },
          {
            id: 'yt_3h25a8v91c',
            name: 'Hoje',
            artist_id: 'artist_ludmilla',
            artist_name: 'Ludmilla',
            album_name: 'Hoje',
            image: 'https://i.ytimg.com/vi_webp/3h25a8v91c/hqdefault.webp',
            audio: 'https://www.youtube.com/watch?v=3h25a8v91c',
            audiodownload_allowed: false,
            duration: 195,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '3h25a8v91c'
          }
        ]
      }
    ]
  },
  {
    id: 'pagode',
    name: 'Pagode & Samba',
    description: 'O melhor do Pagode romântico, Samba de Roda e Clássicos dos 90 e 2000',
    icon: 'music_note',
    color: '#f59e0b',
    bgGradient: 'from-amber-600 via-orange-600 to-yellow-900',
    artists: [
      {
        id: 'artist_sorriso_maroto',
        name: 'Sorriso Maroto',
        genreId: 'pagode',
        bio: 'Referência absoluta no pagode romântico há mais de duas décadas.',
        image: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
        tracks: [
          {
            id: 'yt_8gXj5aB9bC5',
            name: 'Assim Você Mata o Papai',
            artist_id: 'artist_sorriso_maroto',
            artist_name: 'Sorriso Maroto',
            album_name: 'Ao Vivo em Recife',
            image: 'https://i.ytimg.com/vi/8gXj5aB9bC5/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=8gXj5aB9bC5',
            audiodownload_allowed: false,
            duration: 215,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '8gXj5aB9bC5'
          },
          {
            id: 'yt_1hK7c9B3n03',
            name: 'Sinais',
            artist_id: 'artist_sorriso_maroto',
            artist_name: 'Sorriso Maroto',
            album_name: 'Sinais',
            image: 'https://i.ytimg.com/vi/1hK7c9B3n03/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=1hK7c9B3n03',
            audiodownload_allowed: false,
            duration: 230,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '1hK7c9B3n03'
          },
          {
            id: 'yt_9jK8c9B3n04',
            name: '100-30',
            artist_id: 'artist_sorriso_maroto',
            artist_name: 'Sorriso Maroto',
            album_name: 'AAMA',
            image: 'https://i.ytimg.com/vi/9jK8c9B3n04/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=9jK8c9B3n04',
            audiodownload_allowed: false,
            duration: 190,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '9jK8c9B3n04'
          }
        ]
      },
      {
        id: 'artist_thiaguinho',
        name: 'Thiaguinho',
        genreId: 'pagode',
        bio: 'Ex-Exaltasamba e astro do Tardezinha, movimento revolucionário do samba.',
        image: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
        tracks: [
          {
            id: 'yt_1jK8c9B3n05',
            name: 'Falta Você',
            artist_id: 'artist_thiaguinho',
            artist_name: 'Thiaguinho',
            album_name: 'Tardezinha',
            image: 'https://i.ytimg.com/vi/1jK8c9B3n05/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=1jK8c9B3n05',
            audiodownload_allowed: false,
            duration: 205,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '1jK8c9B3n05'
          },
          {
            id: 'yt_1lK8c9B3n06',
            name: 'Caraca, Muleke!',
            artist_id: 'artist_thiaguinho',
            artist_name: 'Thiaguinho',
            album_name: 'Outro Dia, Outra História',
            image: 'https://i.ytimg.com/vi/1lK8c9B3n06/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=1lK8c9B3n06',
            audiodownload_allowed: false,
            duration: 210,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '1lK8c9B3n06'
          }
        ]
      },
      {
        id: 'artist_ferrugem',
        name: 'Ferrugem',
        genreId: 'pagode',
        bio: 'Uma das vozes mais marcantes do pagode moderno no Brasil.',
        image: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=600&auto=format&fit=crop&q=80',
        tracks: [
          {
            id: 'yt_1nK8c9B3n08',
            name: 'Pirata e Tesouro',
            artist_id: 'artist_ferrugem',
            artist_name: 'Ferrugem',
            album_name: 'Pra Prazer',
            image: 'https://i.ytimg.com/vi/1nK8c9B3n08/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=1nK8c9B3n08',
            audiodownload_allowed: false,
            duration: 200,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '1nK8c9B3n08'
          },
          {
            id: 'yt_1oK8c9B3n09',
            name: 'Pra Você Acreditar',
            artist_id: 'artist_ferrugem',
            artist_name: 'Ferrugem',
            album_name: 'Chão de Estrelas',
            image: 'https://i.ytimg.com/vi/1oK8c9B3n09/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=1oK8c9B3n09',
            audiodownload_allowed: false,
            duration: 225,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '1oK8c9B3n09'
          }
        ]
      }
    ]
  },
  {
    id: 'sertanejo',
    name: 'Sertanejo Universitario',
    description: 'Os grandes nomes da música sertaneja, sofrência e modões',
    icon: 'star',
    color: '#10b981',
    bgGradient: 'from-emerald-600 via-teal-600 to-cyan-900',
    artists: [
      {
        id: 'artist_jorge_mateus',
        name: 'Jorge & Mateus',
        genreId: 'sertanejo',
        bio: 'Dupla sertaneja de Goiânia com mais de 15 anos no topo das paradas.',
        image: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=600&auto=format&fit=crop&q=80',
        tracks: [
          {
            id: 'yt_1vK8c9B3n16',
            name: 'Sosseguei',
            artist_id: 'artist_jorge_mateus',
            artist_name: 'Jorge & Mateus',
            album_name: 'Como Sempre Feito Nunca',
            image: 'https://i.ytimg.com/vi/1vK8c9B3n16/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=1vK8c9B3n16',
            audiodownload_allowed: false,
            duration: 200,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '1vK8c9B3n16'
          },
          {
            id: 'yt_1wK8c9B3n17',
            name: 'Propaganda',
            artist_id: 'artist_jorge_mateus',
            artist_name: 'Jorge & Mateus',
            album_name: 'Terra Sem CEP',
            image: 'https://i.ytimg.com/vi/1wK8c9B3n17/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=1wK8c9B3n17',
            audiodownload_allowed: false,
            duration: 185,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '1wK8c9B3n17'
          }
        ]
      },
      {
        id: 'artist_marilia_mendonca',
        name: 'Marília Mendonça',
        genreId: 'sertanejo',
        bio: 'A eterna Rainha da Sofrência, voz inesquecível da música brasileira.',
        image: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=600&auto=format&fit=crop&q=80',
        tracks: [
          {
            id: 'yt_2cK8c9B3n23',
            name: 'Infiel',
            artist_id: 'artist_marilia_mendonca',
            artist_name: 'Marília Mendonça',
            album_name: 'Ao Vivo em Goiânia',
            image: 'https://i.ytimg.com/vi/2cK8c9B3n23/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=2cK8c9B3n23',
            audiodownload_allowed: false,
            duration: 210,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '2cK8c9B3n23'
          },
          {
            id: 'yt_2dK8c9B3n24',
            name: 'Leão',
            artist_id: 'artist_marilia_mendonca',
            artist_name: 'Marília Mendonça',
            album_name: 'Decretos Reais',
            image: 'https://i.ytimg.com/vi/2dK8c9B3n24/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=2dK8c9B3n24',
            audiodownload_allowed: false,
            duration: 170,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '2dK8c9B3n24'
          }
        ]
      }
    ]
  },
  {
    id: 'rock',
    name: 'Rock & Alternativo',
    description: 'Do Rock Nacional atemporal aos clássicos mundiais de guitarras e distorção',
    icon: 'electric_bolt',
    color: '#8b5cf6',
    bgGradient: 'from-purple-700 via-indigo-700 to-blue-950',
    artists: [
      {
        id: 'artist_cbjr',
        name: 'Charlie Brown Jr.',
        genreId: 'rock',
        bio: 'A poesia urbana de Chorão e o skate rock que marcou gerações.',
        image: 'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=600&auto=format&fit=crop&q=80',
        tracks: [
          {
            id: 'yt_2jK8c9B3n30',
            name: 'Só os Loucos Sabem',
            artist_id: 'artist_cbjr',
            artist_name: 'Charlie Brown Jr.',
            album_name: 'Camisa 10 (Joga Bola até na Chuva)',
            image: 'https://i.ytimg.com/vi/2jK8c9B3n30/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=2jK8c9B3n30',
            audiodownload_allowed: false,
            duration: 210,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '2jK8c9B3n30'
          },
          {
            id: 'yt_2kK8c9B3n31',
            name: 'Céu Azul',
            artist_id: 'artist_cbjr',
            artist_name: 'Charlie Brown Jr.',
            album_name: 'Música Popular Caiçara',
            image: 'https://i.ytimg.com/vi/2kK8c9B3n31/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=2kK8c9B3n31',
            audiodownload_allowed: false,
            duration: 200,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '2kK8c9B3n31'
          }
        ]
      },
      {
        id: 'artist_legiao',
        name: 'Legião Urbana',
        genreId: 'rock',
        bio: 'O lírico e inesquecível Renato Russo e os hinos do Rock Brasileiro.',
        image: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=600&auto=format&fit=crop&q=80',
        tracks: [
          {
            id: 'yt_2nK8c9B3n34',
            name: 'Tempo Perdido',
            artist_id: 'artist_legiao',
            artist_name: 'Legião Urbana',
            album_name: 'Dois',
            image: 'https://i.ytimg.com/vi/2nK8c9B3n34/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=2nK8c9B3n34',
            audiodownload_allowed: false,
            duration: 300,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '2nK8c9B3n34'
          },
          {
            id: 'yt_2oK8c9B3n35',
            name: 'Faroeste Caboclo',
            artist_id: 'artist_legiao',
            artist_name: 'Legião Urbana',
            album_name: 'Que País É Este',
            image: 'https://i.ytimg.com/vi/2oK8c9B3n35/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=2oK8c9B3n35',
            audiodownload_allowed: false,
            duration: 540,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '2oK8c9B3n35'
          }
        ]
      }
    ]
  },
  {
    id: 'rap',
    name: 'Rap & Trap Nacional',
    description: 'Lírica pesada, beats modernos e o suprassumo do Hip-Hop BR',
    icon: 'equalizer',
    color: '#6366f1',
    bgGradient: 'from-indigo-600 via-violet-700 to-slate-900',
    artists: [
      {
        id: 'artist_matue',
        name: 'Matuê',
        genreId: 'rap',
        bio: 'Pioneiro do Trap no Brasil e fundador da gravadora 30UMONEY.',
        image: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600&auto=format&fit=crop&q=80',
        tracks: [
          {
            id: 'yt_2wK8c9B3n43',
            name: 'Kenny G',
            artist_id: 'artist_matue',
            artist_name: 'Matuê',
            album_name: 'Máquina do Tempo',
            image: 'https://i.ytimg.com/vi/2wK8c9B3n43/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=2wK8c9B3n43',
            audiodownload_allowed: false,
            duration: 175,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '2wK8c9B3n43'
          },
          {
            id: 'yt_2zK8c9B3n46',
            name: 'Máquina do Tempo',
            artist_id: 'artist_matue',
            artist_name: 'Matuê',
            album_name: 'Máquina do Tempo',
            image: 'https://i.ytimg.com/vi/2zK8c9B3n46/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=2zK8c9B3n46',
            audiodownload_allowed: false,
            duration: 210,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '2zK8c9B3n46'
          }
        ]
      },
      {
        id: 'artist_ret',
        name: 'Filipe Ret',
        genreId: 'rap',
        bio: 'Lenda do Rap Carioca com canções marcantes e vivência de rua.',
        image: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
        tracks: [
          {
            id: 'yt_3aK8c9B3n47',
            name: 'Neurótico de Guerra',
            artist_id: 'artist_ret',
            artist_name: 'Filipe Ret',
            album_name: 'Vivaz',
            image: 'https://i.ytimg.com/vi/3aK8c9B3n47/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=3aK8c9B3n47',
            audiodownload_allowed: false,
            duration: 180,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '3aK8c9B3n47'
          }
        ]
      }
    ]
  },
  {
    id: 'lofi',
    name: 'Lofi & Foco',
    description: 'Batidas calmas para estudar, trabalhar, relaxar e focar',
    icon: 'bedtime',
    color: '#06b6d4',
    bgGradient: 'from-cyan-600 via-blue-700 to-indigo-950',
    artists: [
      {
        id: 'artist_lofi_girl',
        name: 'Lofi Girl & Chillhop',
        genreId: 'lofi',
        bio: 'Melodias relaxantes de piano e sintetizadores com vinil e ruído de chuva.',
        image: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=600&auto=format&fit=crop&q=80',
        tracks: [
          {
            id: 'yt_jfKfPfyJRdk',
            name: 'Lofi Hip Hop Radio Beats to Relax/Study',
            artist_id: 'artist_lofi_girl',
            artist_name: 'Lofi Girl',
            album_name: 'Study Sessions',
            image: 'https://i.ytimg.com/vi/jfKfPfyJRdk/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
            audiodownload_allowed: false,
            duration: 3600,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: 'jfKfPfyJRdk'
          },
          {
            id: 'yt_5qap5aO4i9A',
            name: 'Coffee Shop Rain Chill',
            artist_id: 'artist_lofi_girl',
            artist_name: 'Chillhop Music',
            album_name: 'Rainy Days',
            image: 'https://i.ytimg.com/vi/5qap5aO4i9A/hqdefault.jpg',
            audio: 'https://www.youtube.com/watch?v=5qap5aO4i9A',
            audiodownload_allowed: false,
            duration: 1800,
            origin: 'YOUTUBE',
            source: 'youtube',
            youtubeVideoId: '5qap5aO4i9A'
          }
        ]
      }
    ]
  }
];
