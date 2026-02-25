import { NextRequest, NextResponse } from "next/server";
import {
  getVideoStream,
  getAudioStream,
  getExpectedFileSize,
} from "@/lib/youtube";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const url = typeof body?.url === "string" ? body.url.trim() : "";
    const type = body?.type === "audio" ? "audio" : "video";

    if (!url) {
      return NextResponse.json(
        { error: "URL é obrigatória" },
        { status: 400 }
      );
    }

    if (!url.includes("youtube.com") && !url.includes("youtu.be")) {
      return NextResponse.json(
        { error: "URL deve ser do YouTube" },
        { status: 400 }
      );
    }

    const contentLength = await getExpectedFileSize(url, type);
    const { stream, fileName } =
      type === "audio"
        ? await getAudioStream(url)
        : await getVideoStream(url);

    const contentType =
      type === "audio" ? "audio/mp4" : "video/mp4";

    const headers: Record<string, string> = {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${fileName}"`,
    };
    if (contentLength != null) {
      headers["Content-Length"] = String(contentLength);
    }

    return new NextResponse(stream, { headers });
  } catch (error) {
    console.error("[API] Erro no download:", error);
    const message =
      error instanceof Error ? error.message : "Erro ao baixar";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
