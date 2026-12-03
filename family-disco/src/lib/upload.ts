import { supabaseBrowser } from './supabase/client';

/** Redimensionne côté navigateur : miniature 480 px et version d'affichage 1600 px en WebP (chargement rapide, originaux préservés). */
export async function resizeImage(file: Blob, max: number, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s);
  cv.getContext('2d')!.drawImage(bmp, 0, 0, cv.width, cv.height); bmp.close();
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('encodage impossible'))), 'image/webp', quality));
}
export async function videoPoster(file: File): Promise<Blob | null> {
  const url = URL.createObjectURL(file);
  try {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.src = url;
    await new Promise<void>((ok, ko) => { v.onloadeddata = () => ok(); v.onerror = () => ko(new Error('lecture')); });
    v.currentTime = Math.min(1, (v.duration || 1) / 2);
    await new Promise<void>((ok) => { v.onseeked = () => ok(); });
    const s = Math.min(1, 480 / Math.max(v.videoWidth, v.videoHeight));
    const cv = document.createElement('canvas'); cv.width = Math.round(v.videoWidth * s); cv.height = Math.round(v.videoHeight * s);
    cv.getContext('2d')!.drawImage(v, 0, 0, cv.width, cv.height);
    return await new Promise((res) => cv.toBlob(res, 'image/webp', 0.8));
  } catch { return null; } finally { URL.revokeObjectURL(url); }
}
const safe = (n: string) => n.replace(/[^\w.-]+/g, '_').slice(-60);

/** Envoie le fichier + ses dérivés dans le bucket privé `media`. Retourne les chemins stockés. */
export async function uploadMedia(file: File, prefix: string) {
  const sb = supabaseBrowser(); const id = crypto.randomUUID(); const base = `${prefix}/${id}`;
  const isVideo = file.type.startsWith('video/');
  const up = async (path: string, body: Blob, type: string) => {
    const { error } = await sb.storage.from('media').upload(path, body, { contentType: type, upsert: false });
    if (error) throw new Error(error.message);
    return path;
  };
  const path = await up(`${base}-${safe(file.name)}`, file, file.type || 'application/octet-stream');
  let display: string | null = null; let thumb: string | null = null;
  if (!isVideo) {
    display = await up(`${base}-display.webp`, await resizeImage(file, 1600), 'image/webp');
    thumb = await up(`${base}-thumb.webp`, await resizeImage(file, 480, 0.78), 'image/webp');
  } else {
    const p = await videoPoster(file); if (p) thumb = await up(`${base}-thumb.webp`, p, 'image/webp');
  }
  return { kind: (isVideo ? 'video' : 'photo') as 'photo' | 'video', path, display_path: display, thumb_path: thumb };
}
