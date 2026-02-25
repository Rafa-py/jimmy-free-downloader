"use client";

import { useState } from "react";
import { Download, AlertCircle, ListMusic, X, Check } from "lucide-react";

interface PlaylistVideoItem {
  url: string;
  title: string;
}

interface PlaylistChoice {
  title: string;
  videoCount: number;
  firstVideoUrl: string;
  allVideoUrls: string[];
  allVideoItems: PlaylistVideoItem[];
}

function getFileNameFromDisposition(header: string | null): string {
  if (!header) return "video.mp4";
  const match = header.match(/filename="?([^";\n]+)"?/i);
  return match ? match[1].trim() : "video.mp4";
}

type DownloadType = "video" | "audio";

async function triggerBrowserDownload(
  videoUrl: string,
  type: DownloadType,
  onProgress?: (percent: number, loadedBytes?: number) => void,
  onComplete?: () => void
): Promise<void> {
  const response = await fetch("/api/download", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: videoUrl, type }),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || "Erro ao baixar");
  }

  const total = response.headers.get("Content-Length");
  const totalBytes = total ? parseInt(total, 10) : 0;
  const body = response.body;
  if (!body) {
    const blob = await response.blob();
    const disposition = response.headers.get("Content-Disposition");
    const fileName = getFileNameFromDisposition(disposition);
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(objectUrl);
    onComplete?.();
    return;
  }

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.length;
      if (onProgress) {
        if (totalBytes > 0) {
          const percent = Math.min(100, Math.round((loaded / totalBytes) * 100));
          onProgress(percent);
        } else {
          onProgress(0, loaded);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  const blob = new Blob(chunks as BlobPart[]);
  const disposition = response.headers.get("Content-Disposition");
  const fileName = getFileNameFromDisposition(disposition);
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(objectUrl);
  onComplete?.();
}

export default function DownloadForm() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [playlistChoice, setPlaylistChoice] = useState<PlaylistChoice | null>(null);
  const [choiceLoading, setChoiceLoading] = useState(false);
  const [playlistVideos, setPlaylistVideos] = useState<PlaylistVideoItem[]>([]);
  const [downloadingUrl, setDownloadingUrl] = useState<string | null>(null);
  const [downloadType, setDownloadType] = useState<DownloadType>("video");
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [downloadLoadedBytes, setDownloadLoadedBytes] = useState<number>(0);
  const [downloadComplete, setDownloadComplete] = useState<
    "video" | "audio" | string | null
  >(null);

  const clearFeedback = () => {
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clearFeedback();

    if (!url.trim()) {
      setError("Por favor, insira uma URL");
      return;
    }

    if (!url.includes("youtube.com") && !url.includes("youtu.be")) {
      setError("Por favor, insira uma URL válida do YouTube");
      return;
    }

    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | undefined;
    const downloadType: DownloadType = submitter?.value === "audio" ? "audio" : "video";

    setLoading(true);
    try {
      const infoRes = await fetch("/api/playlist/info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });

      if (!infoRes.ok) {
        const data = await infoRes.json();
        throw new Error(data.error || "Erro ao analisar URL");
      }

      const info = await infoRes.json();

      if (!info.isPlaylist) {
        setDownloadProgress(0);
        setDownloadComplete(null);
        try {
          await triggerBrowserDownload(
            info.videoUrl,
            downloadType,
            (p, loaded) => {
              setDownloadProgress(p);
              if (loaded !== undefined) setDownloadLoadedBytes(loaded);
            },
            () => setDownloadComplete(downloadType)
          );
          setUrl("");
          setSuccess("✓ Download iniciado! Salve o arquivo na pasta que o navegador indicar.");
          setTimeout(() => setSuccess(""), 4000);
        } finally {
          setDownloadProgress(null);
          setDownloadLoadedBytes(0);
        }
        return;
      }

      setDownloadType(downloadType);
      setPlaylistChoice({
        title: info.title,
        videoCount: info.videoCount,
        firstVideoUrl: info.firstVideoUrl,
        allVideoUrls: info.allVideoUrls,
        allVideoItems: info.allVideoItems || info.allVideoUrls.map((u: string) => ({ url: u, title: "Vídeo" })),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setLoading(false);
    }
  };

  const handlePlaylistFirst = async () => {
    if (!playlistChoice) return;
    setChoiceLoading(true);
    setError("");
    setDownloadProgress(0);
    setDownloadComplete(null);
    try {
      await triggerBrowserDownload(
        playlistChoice.firstVideoUrl,
        downloadType,
        (p, loaded) => {
          setDownloadProgress(p);
          if (loaded !== undefined) setDownloadLoadedBytes(loaded);
        },
        () => setDownloadComplete(downloadType)
      );
      setUrl("");
      setPlaylistChoice(null);
      setSuccess("✓ Download do primeiro vídeo iniciado!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao baixar");
    } finally {
      setChoiceLoading(false);
      setDownloadProgress(null);
      setDownloadLoadedBytes(0);
    }
  };

  const handlePlaylistAll = () => {
    if (!playlistChoice) return;
    setPlaylistVideos(playlistChoice.allVideoItems || playlistChoice.allVideoUrls.map((u) => ({ url: u, title: "Vídeo" })));
    setPlaylistChoice(null);
    setUrl("");
    setSuccess(`Clique em "Baixar" em cada vídeo abaixo. Os arquivos serão salvos no seu computador.`);
    setTimeout(() => setSuccess(""), 5000);
  };

  const handleDownloadOne = async (videoUrl: string) => {
    setDownloadingUrl(videoUrl);
    setError("");
    setDownloadProgress(0);
    setDownloadComplete(null);
    try {
      await triggerBrowserDownload(
        videoUrl,
        downloadType,
        (p, loaded) => {
          setDownloadProgress(p);
          if (loaded !== undefined) setDownloadLoadedBytes(loaded);
        },
        () => setDownloadComplete(videoUrl)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao baixar");
    } finally {
      setDownloadingUrl(null);
      setDownloadProgress(null);
      setDownloadLoadedBytes(0);
    }
  };

  const closeModal = () => {
    if (!choiceLoading) setPlaylistChoice(null);
  };

  return (
    <div className="card-jimmy form-card">
      <h2 className="form-card-title">Baixar do YouTube</h2>

      <form onSubmit={handleSubmit} className="form-fields">
        <div className="form-group">
          <label className="form-label">URL do YouTube</label>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=... ou link de playlist"
            className="input-jimmy form-input"
            disabled={loading}
          />
          <p className="form-hint">Cole o link de um vídeo ou de uma playlist</p>
        </div>

        {error && (
          <div className="form-message form-error">
            <AlertCircle size={16} className="form-message-icon" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="form-message form-success">
            <span>✓</span>
            <span>{success}</span>
          </div>
        )}

        <div className="form-submit-buttons">
          <button
            type="submit"
            name="mode"
            value="video"
            disabled={loading}
            className={`btn-jimmy-primary form-submit ${downloadComplete === "video" ? "btn-jimmy-success" : ""}`}
          >
            {downloadComplete === "video" ? (
              <>
                <Check size={20} />
                Baixado
              </>
            ) : (
              <>
                <Download size={20} />
                {loading && (downloadProgress !== null || downloadLoadedBytes > 0)
                  ? downloadProgress !== null && downloadProgress > 0
                    ? `Baixando ${downloadProgress}%`
                    : downloadLoadedBytes > 0
                      ? `Baixando... ${(downloadLoadedBytes / 1024 / 1024).toFixed(1)} MB`
                      : "Baixando..."
                  : loading
                    ? "Analisando..."
                    : "Baixar vídeo"}
              </>
            )}
          </button>
          <button
            type="submit"
            name="mode"
            value="audio"
            disabled={loading}
            className={`btn-jimmy-primary btn-jimmy-audio form-submit ${downloadComplete === "audio" ? "btn-jimmy-success" : ""}`}
          >
            {downloadComplete === "audio" ? (
              <>
                <Check size={20} />
                Baixado
              </>
            ) : (
              <>
                <Download size={20} />
                {loading && (downloadProgress !== null || downloadLoadedBytes > 0)
                  ? downloadProgress !== null && downloadProgress > 0
                    ? `Baixando ${downloadProgress}%`
                    : downloadLoadedBytes > 0
                      ? `Baixando... ${(downloadLoadedBytes / 1024 / 1024).toFixed(1)} MB`
                      : "Baixando..."
                  : loading
                    ? "Analisando..."
                    : "Baixar só áudio"}
              </>
            )}
          </button>
        </div>
      </form>

      {playlistVideos.length > 0 && (
        <div className="playlist-videos-section">
          <h3 className="playlist-videos-title">Vídeos da playlist</h3>
          <p className="playlist-videos-hint">Clique em &quot;Baixar&quot; para salvar cada vídeo no seu computador.</p>
          <ul className="playlist-videos-list">
            {playlistVideos.map((item, index) => (
              <li key={item.url} className="playlist-videos-item">
                <span className="playlist-videos-item-title" title={item.title}>
                  {index + 1}. {item.title}
                </span>
              <button
                type="button"
                className={`btn-jimmy-primary playlist-videos-btn ${downloadComplete === item.url ? "btn-jimmy-success" : ""}`}
                onClick={() => handleDownloadOne(item.url)}
                disabled={downloadingUrl === item.url}
              >
                {downloadComplete === item.url ? (
                  <>
                    <Check size={18} />
                    Baixado
                  </>
                ) : (
                  <>
                    <Download size={18} />
                    {downloadingUrl === item.url
                      ? downloadProgress !== null && downloadProgress > 0
                        ? `Baixando ${downloadProgress}%`
                        : downloadLoadedBytes > 0
                          ? `Baixando... ${(downloadLoadedBytes / 1024 / 1024).toFixed(1)} MB`
                          : "Baixando..."
                      : "Baixar"}
                  </>
                )}
              </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {playlistChoice && (
        <div
          className="playlist-modal-overlay"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="playlist-modal-title"
        >
          <div className="playlist-modal" onClick={(e) => e.stopPropagation()}>
            <div className="playlist-modal-header">
              <ListMusic size={24} className="playlist-modal-icon" />
              <h3 id="playlist-modal-title">É uma playlist</h3>
              <button
                type="button"
                className="playlist-modal-close"
                onClick={closeModal}
                disabled={choiceLoading}
                aria-label="Fechar"
              >
                <X size={20} />
              </button>
            </div>
            <p className="playlist-modal-title-name">{playlistChoice.title}</p>
            <p className="playlist-modal-count">
              Ela tem <strong>{playlistChoice.videoCount}</strong> vídeo
              {playlistChoice.videoCount !== 1 ? "s" : ""}. Como deseja baixar?
            </p>
            <div className="playlist-modal-actions">
              <button
                type="button"
                className="btn-jimmy-primary playlist-modal-btn"
                onClick={handlePlaylistFirst}
                disabled={choiceLoading}
              >
                {choiceLoading && (downloadProgress !== null || downloadLoadedBytes > 0)
                  ? downloadProgress !== null && downloadProgress > 0
                    ? `Baixando ${downloadProgress}%`
                    : downloadLoadedBytes > 0
                      ? `Baixando... ${(downloadLoadedBytes / 1024 / 1024).toFixed(1)} MB`
                      : "Iniciando download..."
                  : choiceLoading
                    ? "Iniciando download..."
                    : "Só o primeiro vídeo"}
              </button>
              <button
                type="button"
                className="btn-jimmy-primary playlist-modal-btn playlist-modal-btn-all"
                onClick={handlePlaylistAll}
                disabled={choiceLoading}
              >
                Ver lista e baixar cada um
              </button>
            </div>
            {choiceLoading && (downloadProgress !== null || downloadLoadedBytes > 0) && (
              <p className="playlist-modal-loading">
                {downloadProgress !== null && downloadProgress > 0
                  ? `Baixando... ${downloadProgress}%`
                  : downloadLoadedBytes > 0
                    ? `Baixando... ${(downloadLoadedBytes / 1024 / 1024).toFixed(1)} MB`
                    : "Iniciando download..."}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
