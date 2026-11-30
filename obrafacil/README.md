# ObraFácil

Gestão e consulta pública de obras municipais. Front em HTML/CSS/JavaScript, servidor em Node.js (Express) e banco **SQLite**.

## Como rodar

1. Instale o **Node.js** (versão 18 ou mais nova): https://nodejs.org
2. Abra esta pasta no VS Code, abra o terminal (**Ctrl + '**) e rode:

```bash
npm install
npm start
```

3. Acesse **http://localhost:3000**

Na primeira execução o banco é criado sozinho em `database/obrafacil.db`, com as 6 obras de exemplo.

**Login inicial:** `admin@obrafacil.gov.br` (ou CPF `529.982.247-25`) — senha `admin123`.


> Abra sempre pelo endereço do servidor (`localhost:3000`). Se abrir os `.html` direto no Live Server, o servidor também precisa estar rodando (`npm start`).

## Estrutura

```
server.js            servidor (Express): serve o site e a API
src/
  schema.sql         tabelas do SQLite (leia este arquivo para entender o banco)
  db.js              conexão com o banco
  seed.js            dados iniciais
  auth.js            login (JWT) e proteção das rotas
  obras.js           rotas das obras
  dashboard.js       números do painel
  publico.js         rotas públicas (cidadão, sem login)
  listas.js          categorias, municípios, responsáveis, empresas, /me
database/            arquivo do banco (criado automaticamente, não vai para o Git)
public/              site (HTML, css/, js/)
```

## Banco de dados (SQLite)

| Tabela | O que guarda |
|---|---|
| `obras` | dados da obra: código, nome, descrição, categoria, município, bairro, órgão, **status** e **progresso físico** |
| `responsaveis` | engenheiros/arquitetos responsáveis |
| `empresas` | empresas contratadas |
| `orcamentos` | valor previsto e valor executado (1 por obra) |
| `cronogramas` | data de início, previsão e data real de conclusão (1 por obra) |
| `historico_progresso` | cada atualização de status/progresso/valor executado |
| `categorias`, `municipios` | listas dos filtros e formulários |
| `usuarios` | quem acessa o sistema (senha criptografada com bcrypt) |

A visão `vw_obras` junta tudo e marca como **atrasada** a obra não concluída com a previsão vencida.

Para ver o banco: extensão **SQLite Viewer** (VS Code) ou o programa **DB Browser for SQLite**.

## API

| Método e rota | Acesso | Para quê |
|---|---|---|
| `POST /api/auth/login` | público | entrar (`{ user, password, remember }`) |
| `GET /api/public/obras` | público | consulta do cidadão (só campos públicos) |
| `GET /api/obras` · `GET /api/obras/:id` | gestor | listar / ver uma obra |
| `POST /api/obras` | gestor | cadastrar |
| `PUT /api/obras/:id` | gestor | editar dados cadastrais |
| `PATCH /api/obras/:id/progresso` | gestor | atualizar status, progresso e valor executado (`{ status, progressoFisico, valorExecutado, observacao }`) |
| `DELETE /api/obras/:id` | administrador | remover |
| `GET /api/dashboard` | gestor | números do painel |
| `GET /api/categorias` · `/municipios` · `/responsaveis` · `/empresas` · `/me` | gestor | listas de apoio |

Rotas do gestor exigem o cabeçalho `Authorization: Bearer <token>`.

## Comandos úteis

```bash
npm start        # inicia o servidor
npm run dev      # inicia e reinicia sozinho quando você altera o código
npm run reset-db # APAGA o banco e recria com os dados de exemplo
```
