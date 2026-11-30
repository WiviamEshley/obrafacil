// Conexão com o SQLite (arquivo database/obrafacil.db) e criação das tabelas.
const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

const dir = path.join(__dirname, "..", "database");
fs.mkdirSync(dir, { recursive: true });

const db = new Database(path.join(dir, "obrafacil.db"));
db.pragma("journal_mode = WAL");   // melhor desempenho e segurança em escritas
db.pragma("foreign_keys = ON");    // faz o SQLite respeitar as chaves estrangeiras

db.exec(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));

module.exports = db;
