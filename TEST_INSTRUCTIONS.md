# ��� Instruções de Teste - YouTube Downloader

## ✅ O que foi implementado:

✓ **Interface Web com Next.js** - UI moderna com Tailwind CSS  
✓ **Prisma + SQLite** - Banco de dados para rastrear downloads  
✓ **API REST Completa** - Endpoints para criar, listar e deletar downloads  
✓ **Worker de Background** - Processa downloads automaticamente  
✓ **youtubedl-core** - Biblioteca para download de vídeos YouTube  
✓ **Progresso em Tempo Real** - UI atualiza conforme progresso  
✓ **Download de Arquivo** - Botão para baixar vídeo já processado  

## ��� Como Testar:

### 1. Iniciar a Aplicação
```bash
npm run dev
```
Abra: http://localhost:3001

### 2. Adicionar um Vídeo para Download
1. Cole uma URL do YouTube (exemplo: https://www.youtube.com/watch?v=... ou https://youtu.be/...)
2. Clique em "Baixar Vídeo"
3. O vídeo é adicionado à fila com status "Na fila"

### 3. Acompanhar o Progresso
- O status muda para "Baixando..." quando o processamento inicia
- A UI atualiza a cada 1 segundo com o status atual
- Quando concluído, muda para "Concluído" com tamanho do arquivo

### 4. Baixar o Arquivo
- Clique no botão ��� (Download) ao lado do vídeo concluído
- O navegador começará o download do arquivo MP4

### 5. Limpar Downloads
- Clique no botão ���️ para deletar um download
- Isso remove do banco de dados

## ��� Testando via API (curl):

### Criar um novo download:
```bash
curl -X POST http://localhost:3001/api/downloads \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.youtube.com/watch?v=dQw4w9WgXcQ"}'
```

### Listar todos os downloads:
```bash
curl http://localhost:3001/api/downloads
```

### Obter detalhes de um download:
```bash
curl http://localhost:3001/api/downloads/[id]
```

### Deletar um download:
```bash
curl -X DELETE http://localhost:3001/api/downloads/[id]
```

### Baixar arquivo (quando concluído):
```bash
curl -O http://localhost:3001/api/downloads/file/[id]
```

## ��� Arquitetura:

```
┌─────────────────────┐
│   UI React Client   │  ← app/page.tsx (Next.js)
└──────────┬──────────┘
           │
           ▼
┌─────────────────────────────────────┐
│      API Routes (Next.js)           │
│  - /api/downloads (POST, GET)       │
│  - /api/downloads/[id] (DELETE)     │
│  - /api/downloads/file/[id] (GET)   │
└──────────┬──────────────────────────┘
           │
           ▼
┌─────────────────────────────────────┐
│    Worker de Background (lib)       │
│  - Processa fila de downloads       │
│  - Executa a cada 3 segundos        │
│  - Atualiza status no BD            │
└──────────┬──────────────────────────┘
           │
           ▼
┌─────────────────────────────────────┐
│  youtube-dl-core + Node.js Streams  │
│  - Faz download de vídeos MP4       │
│  - Salva em /downloads              │
└─────────────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────┐
│    Prisma ORM + SQLite DB          │
│  - Tabela: Download                 │
│  - Tabela: DownloadHistory         │
└─────────────────────────────────────┘
```

## ��� Troubleshooting:

### Se o download ficar em "Baixando..." permanentemente:
- O worker processa 1 download por vez
- Verifique se há erro nos logs do terminal
- Vídeos muito grandes podem levar mais tempo

### Se aparecer erro "URL deve ser do YouTube":
- Certifique-se que está usando URL válida do YouTube
- Tente: `https://www.youtube.com/watch?v=dQw4w9WgXcQ`

### Limpar banco de dados:
```bash
npx prisma migrate reset
```

### Ver/Editar banco de dados visualmente:
```bash
npx prisma studio
```

## ��� Estrutura do Projeto:

```
ytdownloader/
├── app/
│   ├── api/
│   │   └── downloads/          # API Routes
│   │       ├── route.ts        # POST/GET listar
│   │       ├── [id]/
│   │       │   └── route.ts    # DELETE one
│   │       └── file/[id]/
│   │           └── route.ts    # GET download file
│   ├── page.tsx                # Home page
│   └── layout.tsx              # Layout
├── components/
│   ├── DownloadForm.tsx        # Form para URL
│   └── DownloadList.tsx        # Lista de downloads
├── lib/
│   ├── prisma.ts               # Cliente Prisma
│   ├── youtube.ts              # Funções de download
│   ├── downloadQueue.ts        # Gerenciador de fila
│   └── worker.ts               # Worker background
├── prisma/
│   ├── schema.prisma           # Modelos
│   ├── dev.db                  # SQLite DB (gitignored)
│   └── migrations/             # Histórico
└── public/
    └── ...
```

## ��� Próximas Melhorias (Opcional):

1. **Autenticação** - Rastrear downloads por usuário
2. **Convertição de Áudio** - Extrair só áudio em MP3
3. **Seleção de Qualidade** - Escolher 720p, 1080p, etc
4. **Redis Queue** - Para escalar com múltiplos workers
5. **Compressão** - Comprimir vídeo após download
6. **UI em Tempo Real** - WebSockets para atualizações live
7. **Suporte a Playlist** - Baixar várias vídeos de uma vez
8. **Analytics** - Dashboard com estatísticas

## ��� Modelos de Dados:

### Download
- `id` (String, unique): Identificador
- `url` (String): URL do vídeo
- `title` (String): Título do vídeo
- `status` (String): pending | downloading | completed | failed
- `fileName` (String?): Nome do arquivo salvo
- `fileSize` (Int?): Tamanho em bytes
- `error` (String?): Mensagem de erro
- `createdAt` (DateTime): Quando foi criado
- `updatedAt` (DateTime): Última atualização

### DownloadHistory
- `id` (String): Identificador
- `videoTitle` (String): Título
- `videoUrl` (String): URL original
- `fileName` (String?): Arquivo salvo
- `downloadedAt` (DateTime): Data do download

---

Desenvolvido com ❤️ - YouTube Downloader 100% Funcional!
