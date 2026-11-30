<h1 align="center">🏗️ ObraFácil</h1>

<p align="center">
  <strong>Acompanhe. Gerencie. Transparência para todos.</strong><br>
  Plataforma de monitoramento de obras públicas municipais.
</p>

<p align="center">
  Projeto desenvolvido para <strong>avaliação acadêmica</strong>
</p>

---

## 🎓 Informações acadêmicas

| | |
|---|---|
| **Instituição** | Centro Universitário Maurício de Nassau (UniNassau) |
| **Curso** | Análise e Desenvolvimento de Sistemas |
| **Disciplina** | _[nome da disciplina]_ |
| **Professor(a)** | _[nome do professor]_ |
| **Período / Semestre** | _[ex.: 2026.2]_ |

## 👥 Equipe

| Nome | Matrícula | Responsabilidade |
|---|---|---|
| _[Nome completo]_ | _[matrícula]_ | _[ex.: design, front-end...]_ |
| _[Nome completo]_ | _[matrícula]_ | _[...]_ |
| _[Nome completo]_ | _[matrícula]_ | _[...]_ |

---

## 💡 Sobre o projeto

Muitas vezes o cidadão não sabe **o que está sendo construído no seu bairro, quanto custa e se a obra está no prazo**. Do outro lado, o gestor público precisa de uma forma simples de acompanhar dezenas de obras ao mesmo tempo.

O **ObraFácil** resolve os dois lados com uma única plataforma:

- 🔐 **Para o gestor:** cadastrar, acompanhar e gerar relatórios de todas as obras do município.
- 🌐 **Para o cidadão:** consultar as obras de forma aberta e sem precisar de login, com acesso apenas às informações públicas.

## 🎯 Objetivo

Aumentar a **transparência** e facilitar a **gestão** da execução de obras públicas, reunindo em um só lugar o andamento físico, o orçamento, os prazos, os responsáveis e as empresas contratadas.

## 👤 Quem usa

| Perfil | O que faz |
|---|---|
| **Gestor municipal** | entra com login, cadastra obras, acompanha indicadores e exporta relatórios |
| **Cidadão** | consulta as obras do município pela página pública, sem login |

---

## ✨ Funcionalidades

**Área do gestor**
- 📊 **Dashboard** com obras por status, orçamento total, execução financeira por categoria e obras que precisam de atenção
- 📋 **Listagem de obras** com busca e filtros por status, município e categoria
- ➕ **Cadastro de obras** com validação dos dados
- 🔎 **Detalhes da obra:** progresso físico e financeiro, saldo, prazo e dias restantes ou de atraso
- 📑 **Relatórios em Excel:** status, execução financeira, análise de prazos e por categoria
- ⚠️ **Alerta automático de atraso** quando a previsão de conclusão vence

**Consulta pública**
- 🔍 Busca por nome da obra, bairro ou município
- 🏷️ Filtros por município, status e categoria
- ⭐ Obras em destaque e janela com os detalhes de cada obra

**Segurança**
- Login com e-mail ou CPF, senha criptografada e sessão por token
- A página pública não dá acesso à área do gestor

---

## 🖼️ Telas do Sistema

A seguir, estão algumas capturas de tela das principais funcionalidades desenvolvidas no ObraFácil.

### 🔐 Login

<p align="center">
  <img src="docs/prints/login.png" width="700" alt="Tela de Login do ObraFácil">
</p>

### 📊 Dashboard, Obras e Cadastro

<table>
  <tr>
    <td align="center"><strong>Dashboard</strong></td>
    <td align="center"><strong>Obras</strong></td>
    <td align="center"><strong>Cadastro de obra</strong></td>
  </tr>
  <tr>
    <td><img src="docs/prints/dashboard.png" width="300" alt="Dashboard"></td>
    <td><img src="docs/prints/obras.png" width="300" alt="Obras"></td>
    <td><img src="docs/prints/cadastro.png" width="300" alt="Cadastro de obra"></td>
  </tr>
</table>

### 📋 Detalhes e Relatórios

<table>
  <tr>
    <td align="center"><strong>Detalhes da obra</strong></td>
    <td align="center"><strong>Relatórios</strong></td>
  </tr>
  <tr>
    <td><img src="docs/prints/detalhes.png" width="400" alt="Detalhes da obra"></td>
    <td><img src="docs/prints/relatorios.png" width="400" alt="Relatórios"></td>
  </tr>
</table>

### 🌐 Consulta Pública

<p align="center">
  <img src="docs/prints/consulta.png" width="700" alt="Consulta pública de obras">
</p>

---

## 🛠️ Tecnologias

| Camada | Tecnologias |
|---|---|
| Interface | HTML5, CSS3 e JavaScript |
| Servidor | Node.js e Express |
| Armazenamento | SQLite |
| Segurança | JWT e bcrypt |
| Relatórios | SheetJS (arquivos `.xlsx`) |
| Design | Figma |

## 🚀 Como executar

**Pré-requisito:** [Node.js](https://nodejs.org) 18 ou superior.

```bash
git clone https://github.com/SEU-USUARIO/NOME-DO-REPOSITORIO.git
cd NOME-DO-REPOSITORIO
npm install
npm start
```

Acesse **http://localhost:3000**

| | |
|---|---|
| **Login de teste** | `admin@obrafacil.gov.br` (ou CPF `529.982.247-25`) |
| **Senha** | `admin123` |

Para ver a página pública, clique em **Consultar obras como cidadão** na tela de login.

Na primeira execução o sistema cria sozinho os dados de exemplo.

## 🗂️ Estrutura do projeto

```
├── server.js          servidor (site + API)
├── src/               regras do servidor: login, obras, dashboard e rotas públicas
├── database/          arquivo de dados (gerado automaticamente)
└── public/            telas do sistema (HTML, css/ e js/)
```

<details>
<summary><strong>Rotas da API</strong> (para quem quiser consultar)</summary>

<br>

| Rota | Acesso | Função |
|---|---|---|
| `POST /api/auth/login` | público | autenticação |
| `GET /api/public/obras` | público | consulta do cidadão |
| `GET /api/obras` · `GET /api/obras/:id` | gestor | listar e consultar obras |
| `POST /api/obras` | gestor | cadastrar obra |
| `PUT /api/obras/:id` | gestor | editar dados da obra |
| `PATCH /api/obras/:id/progresso` | gestor | atualizar status e progresso |
| `DELETE /api/obras/:id` | administrador | remover obra |
| `GET /api/dashboard` | gestor | indicadores do painel |

</details>

---

<p align="center">
  Projeto acadêmico, sem fins comerciais. Os dados de obras exibidos são fictícios.
</p>
