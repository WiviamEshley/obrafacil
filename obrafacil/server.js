// ObraFácil — servidor (Express + SQLite).
// Serve o site (pasta public/) e a API (/api/...). Rode com:  npm start
const path = require("path");
const express = require("express");
const cors = require("cors");

const db = require("./src/db");
const { seedSeVazio } = require("./src/seed");
const auth = require("./src/auth");

seedSeVazio(db); // cria os dados iniciais na primeira execução

const app = express();
app.disable("x-powered-by");
app.use(cors());                          // permite abrir o front por outra porta (ex.: Live Server na 5500)
app.use(express.json({ limit: "100kb" }));

// API
app.use("/api/auth", auth.router);
app.use("/api/obras", require("./src/obras"));
app.use("/api/dashboard", require("./src/dashboard"));
app.use("/api/public", require("./src/publico"));   // sem login
app.use("/api", require("./src/listas"));
app.use("/api", (req, res) => res.status(404).json({ message: "Rota não encontrada." }));

// Site (somente a pasta public/ é exposta; o banco e o código do servidor NÃO ficam acessíveis)
app.use(express.static(path.join(__dirname, "public")));

// Erros inesperados
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "JSON inválido." });
  console.error(err);
  res.status(500).json({ message: "Erro interno do servidor." });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`ObraFácil rodando em http://localhost:${PORT}`));
