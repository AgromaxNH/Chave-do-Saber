# Portal Chave do Saber — entrega do código-fonte

Este pacote contém o código-fonte da aplicação, rotas de API, modelo do banco,
migrações, testes, arquivos públicos e dependências declaradas.

## Requisitos

- Node.js 22.13 ou superior
- npm
- Banco compatível com Cloudflare D1/SQLite

## Execução local

1. Execute `npm ci`.
2. Configure o banco e as variáveis do ambiente conforme a infraestrutura definida pelo TI.
3. Execute `npm run dev` para desenvolvimento.
4. Execute `npm test` antes da publicação.

## Pastas principais

- `app/`: telas, regras e rotas da aplicação.
- `db/`: conexão e modelo de dados.
- `drizzle/`: migrações do banco.
- `public/`: imagens e demais arquivos públicos.
- `tests/`: testes automatizados.
- `worker/`: entrada do ambiente de execução.

## Segurança

As senhas que estavam embutidas no código do navegador foram substituídas por
`__REDACTED__` nesta cópia. Elas não devem ser reinseridas no código-fonte.
Antes da homologação, o TI deve implementar autenticação no servidor, senhas
com hash, autorização por perfil, variáveis/segredos de ambiente, auditoria e
políticas de recuperação de acesso.

O arquivo de identidade da hospedagem atual e a planilha-fonte operacional não
foram incluídos. O banco de produção e suas credenciais também não fazem parte
desta entrega.

## Implantação corporativa

O TI deve criar um repositório institucional, revisar o código, configurar os
ambientes de desenvolvimento/homologação/produção, provisionar o banco,
executar as migrações e definir o processo de aprovação e publicação.
