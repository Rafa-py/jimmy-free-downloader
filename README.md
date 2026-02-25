# Jimmy Loader

Aplicativo web para baixar vídeos e áudio do YouTube. Desenvolvido em Next.js com [yt-dlp](https://github.com/yt-dlp/yt-dlp).

## Funcionalidades

- **Baixar vídeo** (MP4) a partir do link
- **Baixar só áudio** (M4A) a partir do link
- Suporte a **vídeo único** ou **playlist** (primeiro vídeo ou lista para baixar um a um)
- Progresso do download no botão (porcentagem ou MB recebidos)
- Feedback visual ao concluir (botão verde com "Baixado")

## Pré-requisitos

- **Node.js** 18+ ([nodejs.org](https://nodejs.org))
- **yt-dlp** instalado e acessível no sistema:
  - **Windows:** `winget install yt-dlp.yt-dlp` ou baixe o [yt-dlp.exe](https://github.com/yt-dlp/yt-dlp/releases) e coloque na pasta do projeto ou defina `YT_DLP_PATH` no `.env`
  - **Linux/macOS:** `pip install yt-dlp` ou use o [release](https://github.com/yt-dlp/yt-dlp/releases)

## Como rodar localmente

### 1. Clonar o repositório

```bash
git clone https://github.com/SEU-USUARIO/ytDownloader.git
cd ytDownloader
```

### 2. Instalar dependências

```bash
npm install
```

### 3. Configurar variáveis de ambiente (opcional)

Copie o arquivo de exemplo e edite se precisar:

```bash
cp .env.example .env
```

- **YT_DLP_PATH** (opcional): use apenas se o yt-dlp não estiver no PATH.
  - Caminho completo do executável: `YT_DLP_PATH=C:\caminho\para\yt-dlp.exe`
  - Ou pasta (ex.: do winget): o app procura `yt-dlp.exe` dentro dela ou em subpastas.

### 4. Subir o servidor de desenvolvimento

```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000) no navegador.

### Build para produção

```bash
npm run build
npm start
```

## Scripts

| Comando     | Descrição                    |
| ----------- | ---------------------------- |
| `npm run dev`   | Sobe o app em modo desenvolvimento (webpack) |
| `npm run build` | Gera o build de produção     |
| `npm start`     | Sobe o app em produção       |
| `npm run lint`  | Roda o ESLint                |

## Licença

MIT
