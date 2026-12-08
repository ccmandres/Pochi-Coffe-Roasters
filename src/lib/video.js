// Convierte el link de un video publicado (YouTube, Instagram, TikTok, Vimeo)
// en una URL embebible. Devuelve null si el link no es válido; si es de otra
// plataforma devuelve { embedUrl: null } para mostrar solo un botón "Ver video".

function parseUrl(value) {
  try {
    const url = new URL(String(value ?? '').trim());
    return url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

export function isValidVideoUrl(value) {
  return parseUrl(value) !== null;
}

export function getVideoEmbed(value) {
  const url = parseUrl(value);
  if (!url) return null;
  const host = url.hostname.replace(/^www\.|^m\./, '');
  const parts = url.pathname.split('/').filter(Boolean);
  const id = (s) => (s && /^[\w-]+$/.test(s) ? s : null);

  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    // watch?v=ID · shorts/ID · embed/ID · live/ID
    const vertical = parts[0] === 'shorts';
    const videoId = id(url.searchParams.get('v')) ?? (['shorts', 'embed', 'live'].includes(parts[0]) ? id(parts[1]) : null);
    if (videoId) {
      return { provider: 'YouTube', vertical, embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`, url: url.href };
    }
  }
  if (host === 'youtu.be' && id(parts[0])) {
    return { provider: 'YouTube', vertical: false, embedUrl: `https://www.youtube-nocookie.com/embed/${parts[0]}?rel=0`, url: url.href };
  }
  if (host === 'instagram.com') {
    // /reel/ID, /reels/ID, /p/ID, /tv/ID (opcionalmente precedido por el usuario)
    const i = parts.findIndex((p) => ['reel', 'reels', 'p', 'tv'].includes(p));
    if (i !== -1 && id(parts[i + 1])) {
      const kind = parts[i] === 'reels' ? 'reel' : parts[i];
      return { provider: 'Instagram', vertical: true, embedUrl: `https://www.instagram.com/${kind}/${parts[i + 1]}/embed/`, url: url.href };
    }
  }
  if (host === 'tiktok.com') {
    const i = parts.indexOf('video');
    if (i !== -1 && /^\d+$/.test(parts[i + 1] ?? '')) {
      return { provider: 'TikTok', vertical: true, embedUrl: `https://www.tiktok.com/embed/v2/${parts[i + 1]}`, url: url.href };
    }
  }
  if (host === 'vimeo.com' && /^\d+$/.test(parts[0] ?? '')) {
    return { provider: 'Vimeo', vertical: false, embedUrl: `https://player.vimeo.com/video/${parts[0]}`, url: url.href };
  }

  return { provider: null, vertical: false, embedUrl: null, url: url.href };
}
