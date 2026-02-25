"use client";

import DownloadForm from "@/components/DownloadForm";
import { Logo } from "@/components/Logo";

export default function Home() {
  return (
    <div className="app-wrapper">
      <div className="bg-canvas" aria-hidden="true">
        <div className="bg-gradient" />
        <div className="bg-vignette" />
        <div className="bg-particles" />
        <div className="bg-streak" />
      </div>
      <main className="app-content">
        <div className="page-inner">
          <header className="home-header">
            <Logo size="large" />
            <h1 className="home-title title-gradient">Jimmy Loader</h1>
            <p className="home-subtitle">
              Baixe vídeos do YouTube direto no seu navegador. Cole o link e
              baixe.
            </p>
          </header>

          <DownloadForm />
        </div>
      </main>
    </div>
  );
}
