import { NextRequest, NextResponse } from "next/server";
import { getUrlInfo } from "@/lib/playlist";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { url } = body;

    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { error: "URL é obrigatória" },
        { status: 400 }
      );
    }

    const trimmed = url.trim();
    if (!trimmed.includes("youtube.com") && !trimmed.includes("youtu.be")) {
      return NextResponse.json(
        { error: "URL deve ser do YouTube (youtube.com ou youtu.be)" },
        { status: 400 }
      );
    }

    const info = await getUrlInfo(trimmed);
    return NextResponse.json(info);
  } catch (error) {
    console.error("[API] Erro ao obter info da URL:", error);
    const message =
      error instanceof Error ? error.message : "Erro ao analisar URL";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
