import ytpl from "@distube/ytpl";

export interface PlaylistVideoItem {
  url: string;
  title: string;
}

export interface PlaylistInfo {
  isPlaylist: true;
  title: string;
  videoCount: number;
  firstVideoUrl: string;
  allVideoUrls: string[];
  allVideoItems: PlaylistVideoItem[];
}

export interface SingleVideoInfo {
  isPlaylist: false;
  videoUrl: string;
}

export type UrlInfo = PlaylistInfo | SingleVideoInfo;

/**
 * Verifica se a URL é de uma playlist (tem parâmetro list= ou path /playlist).
 */
export function isPlaylistUrl(url: string): boolean {
  try {
    const u = url.trim();
    if (u.includes("list=")) return true;
    if (u.includes("youtube.com/playlist")) return true;
    return false;
  } catch {
    return false;
  }
}

/**
 * Obtém informações da URL: se for playlist, retorna título, quantidade e URLs dos vídeos;
 * se for vídeo único, retorna a URL normalizada.
 */
export async function getUrlInfo(inputUrl: string): Promise<UrlInfo> {
  const url = inputUrl.trim();
  if (!url.includes("youtube.com") && !url.includes("youtu.be")) {
    throw new Error("URL deve ser do YouTube");
  }

  let playlistId: string | null = null;
  try {
    playlistId = await ytpl.getPlaylistID(url);
  } catch {
    // Pode ser só vídeo
  }

  if (!playlistId || !ytpl.validateID(playlistId)) {
    return {
      isPlaylist: false,
      videoUrl: url,
    };
  }

  const playlist = await ytpl(playlistId, { limit: Infinity });
  const items = playlist.items || [];
  const allVideoItems: PlaylistVideoItem[] = items.map(
    (item: { shortUrl?: string; url?: string; id?: string; title?: string }) => {
      let videoUrl = "";
      if (item.shortUrl) videoUrl = item.shortUrl;
      else if (item.url) videoUrl = item.url;
      else if ((item as { id?: string }).id)
        videoUrl = `https://www.youtube.com/watch?v=${(item as { id: string }).id}`;
      return {
        url: videoUrl,
        title: (item as { title?: string }).title || "Vídeo",
      };
    }
  ).filter((i) => i.url);

  const allVideoUrls = allVideoItems.map((i) => i.url);
  const firstVideoUrl = allVideoUrls[0] || url;

  return {
    isPlaylist: true,
    title: playlist.title || "Playlist",
    videoCount: playlist.total_items ?? allVideoUrls.length,
    firstVideoUrl,
    allVideoUrls,
    allVideoItems,
  };
}
