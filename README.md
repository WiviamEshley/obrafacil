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
| **Período / Semestre** | 2026.2 |

## 👥 Equipe

| Nome | Matrícula | 
|---|---| 
| Wíviam Eshley Anacleto da Silva| 01751563 | 
| Anna Luiza Sobral | 01747584 | 
| João Vitor Rodrigues da Silva | 01747616 | 
| _Kledson Tenório dos Santos_ | _01750385_ | 
| Maria Clara Matos Duarte | 01747494| 
| Alex Johny Santos da Silva | 01124089 | 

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

Confira algumas das principais telas e funcionalidades desenvolvidas no ObraFácil.

### 🔐 Login

<p align="center">
  <img src="obrafacil/docs/prints/login.png" alt="Tela de Login" width="800">
</p>

### 📊 Dashboard

<p align="center">
  <img src="obrafacil/docs/prints/dashboard.png" alt="Dashboard do sistema" width="800">
</p>

### 🏗️ Gerenciamento de Obras

<p align="center">
  <img src="obrafacil/docs/prints/obras.png" alt="Listagem de Obras" width="800">
</p>

### 📝 Cadastro de Obra

<p align="center">
  <img src="obrafacil/docs/prints/cadastro.png" alt="Cadastro de Obra" width="800">
</p>

### 🔎 Detalhes da Obra

<p align="center">
  <img src="obrafacil/docs/prints/detalhes.png" alt="Detalhes da Obra" width="800">
</p>

### 📑 Relatórios

<p align="center">
  <img src="obrafacil/docs/prints/relatorios.png" alt="Relatórios do Sistema" width="800">
</p>

### 🌐 Consulta Pública

<p align="center">
  <img src="obrafacil/docs/prints/consulta.png" alt="Consulta Pública de Obras" width="800">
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
git clone https://github.com/WiviamEshley/obrafacil.git
dentro do terminal do vs code, digite:
cd obrafacil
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
