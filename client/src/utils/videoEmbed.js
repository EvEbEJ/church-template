export function getVideoEmbed(url) {
  if (typeof url !== 'string') return null;

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;

  const host = parsed.hostname.toLowerCase();
  const youtubeHosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtu.be']);
  const vimeoHosts = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com']);

  if (youtubeHosts.has(host)) {
    const parts = parsed.pathname.split('/').filter(Boolean);
    const videoId = host.includes('youtu.be')
      ? parts[0]
      : parsed.searchParams.get('v') || (['embed', 'shorts'].includes(parts[0]) ? parts[1] : null);
    if (!videoId || !/^[a-zA-Z0-9_-]+$/.test(videoId)) return null;
    return {
      platform: 'YouTube',
      url: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`,
    };
  }

  if (vimeoHosts.has(host)) {
    const parts = parsed.pathname.split('/').filter(Boolean);
    const videoId = host === 'player.vimeo.com' ? parts[1] : parts[0];
    if (!videoId || !/^\d+$/.test(videoId)) return null;
    return {
      platform: 'Vimeo',
      url: `https://player.vimeo.com/video/${videoId}`,
    };
  }

  return null;
}
