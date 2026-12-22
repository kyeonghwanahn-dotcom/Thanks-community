import {supabase} from './supabase';

export const IMAGE_BUCKET = 'thanks-post-images';
export const VIDEO_BUCKET = 'thanks-post-videos';
export const MAX_IMAGES = 5;
export const IMAGE_LIMIT = 1024 * 1024;
export const VIDEO_LIMIT = 30 * 1024 * 1024;
export type UploadedMedia = {image_paths: string[]; video_path: string | null; youtube_id: string | null};
export const emptyMedia = (): UploadedMedia => ({image_paths: [], video_path: null, youtube_id: null});

export function youtubeId(input: string): string | null {
  if (!input.trim()) return null;
  try {
    const url = new URL(input.trim());
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    const host = url.hostname.toLowerCase();
    let id: string | undefined | null;
    const segments = url.pathname.split('/').filter(Boolean);
    if (host === 'youtu.be') id = segments[0];
    else if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'].includes(host)) {
      id = url.pathname === '/watch' ? url.searchParams.get('v') : ['shorts', 'embed', 'live'].includes(segments[0]) ? segments[1] : null;
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {return null;}
}
export function readableError(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') return error.message;
  return fallback;
}

export async function compressImage(file: File): Promise<Blob> {
  if (!['image/jpeg','image/png','image/webp','image/gif','image/bmp','image/avif','image/heic','image/heif'].includes(file.type))
    throw new Error('지원되는 사진 파일(JPG, PNG, WebP 등)을 선택하세요.');
  if (file.size > 25 * 1024 * 1024) throw new Error('원본 사진은 25MB 이하로 선택하세요.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    try {await img.decode();} catch {throw new Error('이 사진 형식을 읽을 수 없습니다. JPG 또는 PNG로 변환해 주세요.');}
    const canvas = document.createElement('canvas');
    let scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const ctx = canvas.getContext('2d');
    if (!ctx || !img.naturalWidth || !img.naturalHeight) throw new Error('사진을 처리하지 못했습니다.');
    for (let i = 0; i < 6; i++) {
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.86, 0.72, 0.55]) {
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (blob && blob.size <= IMAGE_LIMIT) return blob;
      }
      scale *= 0.72;
    }
    throw new Error('사진을 1MB 이하로 압축하지 못했습니다. 다른 사진을 선택하세요.');
  } finally {URL.revokeObjectURL(url);}
}

export async function uploadMedia(userId: string, images: File[], video: File | null, id: string | null, onProgress: (status:string)=>void, result:UploadedMedia) {
  if (!supabase) throw new Error('첨부파일 업로드에는 Supabase 연결이 필요합니다.');
  result.youtube_id = id;
  if (images.length > MAX_IMAGES) throw new Error('사진은 최대 5장입니다.');
  const total = images.length + (video ? 1 : 0);
  let index = 0;
  for (const file of images) {
    onProgress(`사진 압축 및 업로드 중 (${++index}/${total})`);
    const blob = await compressImage(file);
    const path = `${userId}/${crypto.randomUUID()}.jpg`;
    const {error} = await supabase.storage.from(IMAGE_BUCKET).upload(path, blob, {contentType:'image/jpeg',upsert:false,cacheControl:'300'});
    if (error) throw error;
    result.image_paths.push(path);
  }
  if (video) {
    if (video.type !== 'video/mp4' || video.size > VIDEO_LIMIT) throw new Error('30MB 이하 MP4 영상만 첨부할 수 있습니다.');
    onProgress(`영상 업로드 중 (${++index}/${total})`);
    const path = `${userId}/${crypto.randomUUID()}.mp4`;
    const {error} = await supabase.storage.from(VIDEO_BUCKET).upload(path, video, {contentType:'video/mp4',upsert:false,cacheControl:'300'});
    if (error) throw error;
    result.video_path = path;
  }
}

// Storage API is used so object bytes are removed as well as metadata.
export async function removeMedia(media: Partial<UploadedMedia>): Promise<boolean> {
  if (!supabase) return true;
  const tasks = [];
  if (media.image_paths?.length) tasks.push(supabase.storage.from(IMAGE_BUCKET).remove(media.image_paths));
  if (media.video_path) tasks.push(supabase.storage.from(VIDEO_BUCKET).remove([media.video_path]));
  try {return (await Promise.all(tasks)).every(r => !r.error);}
  catch {return false;}
}
