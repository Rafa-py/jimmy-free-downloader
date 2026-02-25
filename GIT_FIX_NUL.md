# Corrigir erro "unable to index file 'nul'" no Windows

No Windows, `nul` é um nome reservado (dispositivo do sistema). Se o Git tentar indexar algo com esse nome, a operação falha.

## Passos

1. **Desfazer o stage (unstage) de tudo:**
   ```bash
   git reset
   ```

2. **Remover a pasta de build do Next.js** (ela não deve ir para o repositório e às vezes gera o caminho "nul" no Windows):
   ```bash
   rm -rf .next
   ```
   No PowerShell: `Remove-Item -Recurse -Force .next` (se existir).

3. **Verificar se há entrada "nul" no índice** (e removê-la se existir):
   ```bash
   git ls-files | grep -i nul
   ```
   Se aparecer algo como `nul`, remova do índice:
   ```bash
   git rm --cached nul
   ```

4. **Adicionar de novo apenas o que importa:**
   ```bash
   git add .
   ```

O `.gitignore` já foi atualizado para ignorar `.next/`, `*-player-script.js` e `nul`. Depois desses passos, o `git add .` deve funcionar.
