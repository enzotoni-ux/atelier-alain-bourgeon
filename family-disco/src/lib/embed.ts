/** Seuls YouTube, Spotify et Deezer sont autorisés (intégrations officielles, aucune lecture automatique). */
export type Embed = { provider: 'youtube' | 'spotify' | 'deezer'; src: string };

export function toEmbed(raw: string): Embed | null {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const h = u.hostname.replace(/^www\.|^m\./, '');
  if (h === 'youtube.com' || h === 'youtu.be' || h === 'music.youtube.com') {
    const list = u.searchParams.get('list');
    const v = h === 'youtu.be' ? u.pathname.slice(1) : u.searchParams.get('v');
    if (v && /^[\w-]{6,15}$/.test(v)) return { provider: 'youtube', src: `https://www.youtube-nocookie.com/embed/${v}?enablejsapi=1&rel=0&playsinline=1` };
    if (list && /^[\w-]+$/.test(list)) return { provider: 'youtube', src: `https://www.youtube-nocookie.com/embed/videoseries?list=${list}&enablejsapi=1&rel=0&playsinline=1` };
    return null;
  }
  if (h === 'open.spotify.com') {
    const m = u.pathname.match(/^\/(?:intl-[a-z]+\/)?(track|album|playlist|episode|show)\/([A-Za-z0-9]+)/);
    return m ? { provider: 'spotify', src: `https://open.spotify.com/embed/${m[1]}/${m[2]}` } : null;
  }
  if (h === 'deezer.com' || h === 'deezer.page.link') {
    const m = u.pathname.match(/\/(track|album|playlist)\/(\d+)/);
    return m ? { provider: 'deezer', src: `https://widget.deezer.com/widget/dark/${m[1]}/${m[2]}` } : null;
  }
  return null;
}
