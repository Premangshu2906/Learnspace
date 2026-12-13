import type { Video } from './types';

export function extractPlaylistId(value: string): string | null {
  const trimmed = value.trim();
  if (/^[a-zA-Z0-9_-]{10,}$/.test(trimmed) && !trimmed.includes('http')) return trimmed;
  try { return new URL(trimmed).searchParams.get('list'); } catch { return null; }
}

export async function fetchPlaylistVideos(playlistId: string, apiKey: string): Promise<Video[]> {
  if (!apiKey) throw new Error('Add your YouTube Data API key in the .env file to import playlist video titles.');
  const videos: Video[] = [];
  let pageToken = '';
  do {
    const params = new URLSearchParams({part:'snippet', maxResults:'50', playlistId, key:apiKey});
    if (pageToken) params.set('pageToken', pageToken);
    const response = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?${params}`);
    const body = await response.json();
    if (!response.ok) throw new Error(body?.error?.message || 'YouTube playlist could not be loaded. Check your API key and playlist privacy.');
    for (const item of body.items ?? []) {
      const videoId = item.snippet?.resourceId?.videoId;
      if (!videoId) continue;
      videos.push({ id:videoId, title:item.snippet?.title || 'Untitled video', position:item.snippet?.position ?? videos.length, thumbnail:item.snippet?.thumbnails?.medium?.url || item.snippet?.thumbnails?.default?.url });
    }
    pageToken = body.nextPageToken || '';
  } while (pageToken);
  return videos.sort((a,b)=>a.position-b.position);
}
