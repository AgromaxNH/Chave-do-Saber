# Chave do Saber - versão Node.js + PostgreSQL

Esta versão mantém o frontend Next.js e as regras de negócio/API existentes, removendo a dependência de Cloudflare Worker, D1, R2, Vinext, Vite e scripts Linux de build.

## Arquitetura

- Frontend e rotas de API: Next.js 16 / Node.js 22
- Banco: PostgreSQL 17
- ORM: Drizzle ORM
- Arquivos de avaliações: filesystem persistente em `STORAGE_DIR`
- Desenvolvimento: Windows, Linux ou macOS

## Rodar localmente com PostgreSQL instalado

1. Copie `.env.example` para `.env.local` e ajuste `DATABASE_URL`.
2. Instale as dependências:

```bash
npm install
```

3. Crie/atualize as tabelas principais:

```bash
npm run db:push
```

4. Inicie:

```bash
npm run dev
```

Acesse `http://localhost:3000`.

As tabelas auxiliares (notificações, onboarding e registros de avaliação) continuam sendo criadas pela própria aplicação na primeira utilização, preservando o comportamento do código original.

## Rodar com Docker

Primeiro suba somente o banco:

```bash
docker compose up -d postgres
```

Crie `.env.local` com:

```env
DATABASE_URL=postgresql://chave_saber:chave_saber@localhost:5432/chave_saber
STORAGE_DIR=./storage
```

Depois:

```bash
npm install
npm run db:push
docker compose up --build
```

## Mudanças técnicas realizadas

- `npm run dev`: agora usa `next dev`.
- `npm run build`: agora usa `next build`, sem Bash/WSL.
- `npm start`: agora usa `next start`.
- D1 foi substituído por PostgreSQL.
- Foi criada uma camada de compatibilidade para preservar as chamadas existentes `prepare().bind().all()/first()/run()/batch()` e, assim, reduzir mudanças nas regras de negócio.
- R2 foi substituído por armazenamento local persistente, mantendo `put/get/delete` usados pelas rotas.
- O schema Drizzle foi convertido de SQLite para PostgreSQL.
- Consultas específicas do SQLite (`INSERT OR IGNORE`/`INSERT OR REPLACE`) foram convertidas para `ON CONFLICT`.

## Atenção antes de produção

O código original entregue contém credenciais de login substituídas por `__REDACTED__` no frontend. Portanto, o mecanismo de autenticação original não está funcionalmente completo. Para produção, mova autenticação e autorização para o servidor, use hash de senha e sessão segura. Isso é separado das regras de negócio do programa e não foi reescrito nesta conversão inicial.

As migrations antigas em `drizzle/` são do D1/SQLite e foram mantidas apenas como histórico. As novas migrations PostgreSQL devem ser geradas em `drizzle-postgres/`.
