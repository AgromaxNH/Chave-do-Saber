# Conversão técnica realizada

Objetivo: manter o frontend e as regras de negócio do Chave do Saber, executando a aplicação como Node.js/Next.js tradicional.

## Mantido
- `app/page.tsx`, estilos e assets do frontend.
- Rotas `/api/*` e regras de validação, cálculo de progresso, Sprints, avaliações, onboarding, notificações e importação da Academy.
- Catálogos JSON e regras CNHi.
- Formatos das respostas das APIs.

## Substituído
- Cloudflare D1 -> PostgreSQL.
- Cloudflare R2 -> filesystem persistente (`STORAGE_DIR`).
- Vinext/Vite/Worker -> Next.js nativo sobre Node.js.
- Bash/WSL para dev/build -> comandos npm multiplataforma.

## Compatibilidade
`db/index.ts` fornece uma camada compatível com a API D1 usada pelo código (`prepare`, `bind`, `all`, `first`, `run`, `batch`). Isso evita reescrever a lógica de negócio das rotas neste primeiro estágio.

## Pendência deliberada
A autenticação original foi entregue com senhas `__REDACTED__` e validação no frontend. Ela precisa ser substituída por autenticação server-side antes da produção.
