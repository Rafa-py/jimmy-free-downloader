import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { Readable } from "stream";

/**
 * Resolve o comando yt-dlp:
 * - Se YT_DLP_PATH for um arquivo que existe, usa esse executável.
 * - Se for uma pasta (ex.: pasta do winget), procura yt-dlp.exe dentro dela ou em subpastas (1 nível).
 * - Caso contrário usa "yt-dlp" ou "yt-dlp.exe" no PATH.
 */
function getYtDlpCommand(): string {
  const raw = process.env.YT_DLP_PATH?.trim();
  if (!raw) return process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp";

  const normalized = path.normalize(raw);
  if (fs.existsSync(normalized)) {
    if (fs.statSync(normalized).isFile()) return normalized;
    if (fs.statSync(normalized).isDirectory()) {
      const exeName = process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp";
      const inDir = path.join(normalized, exeName);
      if (fs.existsSync(inDir)) return inDir;
      const subdirs = fs.readdirSync(normalized, { withFileTypes: true });
      for (const d of subdirs) {
        if (d.isDirectory()) {
          const inSub = path.join(normalized, d.name, exeName);
          if (fs.existsSync(inSub)) return inSub;
        }
      }
    }
  }
  return process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp";
}

const YT_DLP_MISSING_MSG =
  "yt-dlp não encontrado. Instale em https://github.com/yt-dlp/yt-dlp (ex.: winget install yt-dlp.yt-dlp) ou defina a variável de ambiente YT_DLP_PATH com o caminho do executável.";

async function ensureYtDlp(): Promise<void> {
  return new Promise((resolve, reject) => {
    const cmd = getYtDlpCommand();
    const proc = spawn(cmd, ["--version"], {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    proc.on("error", (err) => {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        reject(new Error(YT_DLP_MISSING_MSG));
      } else reject(err);
    });
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(YT_DLP_MISSING_MSG));
    });
  });
}

export function extractVideoId(url: string): string | null {
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m) return m[1];
  }
  return null;
}

export interface VideoInfo {
  title: string;
  duration: number;
  author: string;
  videoId: string;
}

function runYtDlp(args: string[], url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const proc = spawn(getYtDlpCommand(), [...args, url], {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    let stdout = "";
    let stderr = "";
    proc.stdout?.setEncoding("utf8").on("data", (chunk) => {
      stdout += chunk;
    });
    proc.stderr?.on("data", (chunk) => {
      stderr += chunk;
    });
    proc.on("error", (err) => {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        reject(new Error(YT_DLP_MISSING_MSG));
      } else reject(err);
    });
    proc.on("close", (code) => {
      if (code === 0) resolve(stdout.trim());
      else reject(new Error(stderr || stdout || `yt-dlp saiu com código ${code}`));
    });
  });
}

export async function getVideoInfo(url: string): Promise<VideoInfo> {
  const videoId = extractVideoId(url);
  if (!videoId) {
    return {
      title: "Video",
      duration: 0,
      author: "Unknown",
      videoId: "",
    };
  }
  try {
    const raw = await runYtDlp(["--dump-json", "--no-download"], url);
    const data = JSON.parse(raw) as {
      title?: string;
      duration?: number;
      uploader?: string;
      id?: string;
    };
    return {
      title: data.title || "Video",
      duration: Number(data.duration) || 0,
      author: data.uploader || "Unknown",
      videoId: data.id || videoId,
    };
  } catch (error) {
    console.error(`[YOUTUBE] Erro ao obter info:`, error);
    return {
      title: "Video",
      duration: 0,
      author: "Unknown",
      videoId: "",
    };
  }
}

interface YtDlpFormat {
  format_id?: string;
  ext?: string;
  filesize?: number;
  filesize_approx?: number;
  vcodec?: string;
  acodec?: string;
}

/** Tamanho esperado em bytes do arquivo (para o formato que será baixado), ou null se indisponível. */
export async function getExpectedFileSize(
  url: string,
  type: "video" | "audio"
): Promise<number | null> {
  try {
    const raw = await runYtDlp(["--dump-json", "--no-download"], url);
    const data = JSON.parse(raw) as { formats?: YtDlpFormat[] };
    const formats = data.formats || [];
    if (formats.length === 0) return null;

    const size = (f: YtDlpFormat) =>
      f.filesize ?? f.filesize_approx ?? 0;

    if (type === "audio") {
      const audioOnly = formats.filter(
        (f) =>
          (f.vcodec === "none" || !f.vcodec) &&
          (f.acodec && f.acodec !== "none")
      );
      const preferM4a = audioOnly.filter((f) => f.ext === "m4a");
      const candidates = preferM4a.length > 0 ? preferM4a : audioOnly;
      if (candidates.length === 0) return null;
      const best = candidates.reduce((a, b) =>
        size(a) >= size(b) ? a : b
      );
      const n = size(best);
      return n > 0 ? n : null;
    }

    const withVideo = formats.filter(
      (f) => f.vcodec && f.vcodec !== "none"
    );
    const preferMp4 = withVideo.filter((f) => f.ext === "mp4");
    const candidates = preferMp4.length > 0 ? preferMp4 : withVideo;
    if (candidates.length === 0) return null;
    const best = candidates.reduce((a, b) =>
      size(a) >= size(b) ? a : b
    );
    const n = size(best);
    return n > 0 ? n : null;
  } catch {
    return null;
  }
}

function sanitizeFileName(title: string, videoId: string, ext: string): string {
  const sanitized = title
    .replace(/[^a-z0-9]/gi, "_")
    .toLowerCase()
    .substring(0, 50);
  return `${sanitized}_${videoId}.${ext}`;
}

/**
 * Retorna um stream do vídeo usando yt-dlp (saída para stdout).
 * Requer yt-dlp instalado no sistema.
 */
export async function getVideoStream(url: string): Promise<{
  stream: ReadableStream<Uint8Array>;
  fileName: string;
}> {
  const videoId = extractVideoId(url);
  if (!videoId) {
    throw new Error("URL inválida: não foi possível extrair o ID do vídeo");
  }

  await ensureYtDlp();

  const info = await getVideoInfo(url);
  const fileName = sanitizeFileName(info.title || "video", videoId, "mp4");

  const proc = spawn(
    getYtDlpCommand(),
    [
      "-o",
      "-",
      "-f",
      "best[ext=mp4]/best",
      "--no-warnings",
      "--no-playlist",
      url,
    ],
    {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    }
  );

  const nodeStream = proc.stdout;
  if (!nodeStream) {
    throw new Error("Stream não disponível");
  }

  proc.stderr?.on("data", (chunk) => {
    console.warn("[yt-dlp]", chunk.toString().trim());
  });

  proc.on("error", (err) => {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT") nodeStream.destroy(new Error(YT_DLP_MISSING_MSG));
    else nodeStream.destroy(err);
  });

  proc.on("close", (code, signal) => {
    if (code !== 0 && code !== null) {
      nodeStream.destroy(new Error(`yt-dlp saiu com código ${code}`));
    }
  });

  const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
  return { stream: webStream, fileName };
}

/**
 * Retorna um stream só de áudio usando yt-dlp (bestaudio, geralmente m4a).
 */
export async function getAudioStream(url: string): Promise<{
  stream: ReadableStream<Uint8Array>;
  fileName: string;
}> {
  const videoId = extractVideoId(url);
  if (!videoId) {
    throw new Error("URL inválida: não foi possível extrair o ID do vídeo");
  }

  await ensureYtDlp();

  const info = await getVideoInfo(url);
  const fileName = sanitizeFileName(info.title || "audio", videoId, "m4a");

  const proc = spawn(
    getYtDlpCommand(),
    [
      "-o",
      "-",
      "-f",
      "bestaudio[ext=m4a]/bestaudio",
      "--no-warnings",
      "--no-playlist",
      url,
    ],
    {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    }
  );

  const nodeStream = proc.stdout;
  if (!nodeStream) {
    throw new Error("Stream não disponível");
  }

  proc.stderr?.on("data", (chunk) => {
    console.warn("[yt-dlp]", chunk.toString().trim());
  });

  proc.on("error", (err) => {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT") nodeStream.destroy(new Error(YT_DLP_MISSING_MSG));
    else nodeStream.destroy(err);
  });

  proc.on("close", (code, signal) => {
    if (code !== 0 && code !== null) {
      nodeStream.destroy(new Error(`yt-dlp saiu com código ${code}`));
    }
  });

  const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
  return { stream: webStream, fileName };
}
