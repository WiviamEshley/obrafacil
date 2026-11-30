// Login (JWT) e proteção das rotas do gestor.
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("./db");

const SECRET = process.env.JWT_SECRET || "dev-secret-troque-em-producao";
if (!process.env.JWT_SECRET) console.warn("AVISO: defina a variável JWT_SECRET antes de publicar o sistema.");

const ROTULO = { administrador: "Administrador", gestor: "Gestor" };
const router = express.Router();

// Limite simples de tentativas de login por IP: 10 a cada 15 minutos
const tentativas = new Map();
function limitaTentativas(req, res, next) {
  const agora = Date.now();
  const lista = (tentativas.get(req.ip) || []).filter((t) => agora - t < 15 * 60 * 1000);
  if (lista.length >= 10) return res.status(429).json({ message: "Muitas tentativas. Aguarde alguns minutos e tente novamente." });
  lista.push(agora);
  tentativas.set(req.ip, lista);
  next();
}

// POST /api/auth/login   body: { user: "email-ou-cpf", password, remember }
router.post("/login", limitaTentativas, (req, res) => {
  const { user, password, remember } = req.body || {};
  const msgErro = { message: "E-mail/CPF ou senha incorretos." }; // mesma mensagem para qualquer falha

  if (typeof user !== "string" || typeof password !== "string" || !user.trim() || !password) {
    return res.status(401).json(msgErro);
  }

  const login = user.trim();
  const u = login.includes("@")
    ? db.prepare("SELECT * FROM usuarios WHERE email = ? AND ativo = 1").get(login.toLowerCase())
    : db.prepare("SELECT * FROM usuarios WHERE cpf = ? AND ativo = 1").get(login.replace(/\D/g, ""));

  if (!u || !bcrypt.compareSync(password, u.senha_hash)) return res.status(401).json(msgErro);

  const token = jwt.sign({ sub: u.id, perfil: u.perfil }, SECRET, { expiresIn: remember ? "30d" : "8h" });
  res.json({ token, user: { name: u.nome, role: ROTULO[u.perfil] } });
});

// Middleware: exige "Authorization: Bearer <token>" válido
function exigeLogin(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Faça login para continuar." });

  try {
    const dados = jwt.verify(token, SECRET);
    const u = db.prepare("SELECT id, nome, perfil FROM usuarios WHERE id = ? AND ativo = 1").get(dados.sub);
    if (!u) return res.status(401).json({ message: "Usuário inválido." });
    req.usuario = u;
    next();
  } catch {
    res.status(401).json({ message: "Sessão expirada. Faça login novamente." });
  }
}

// Middleware: só o perfil informado passa (ex.: exigePerfil("administrador"))
const exigePerfil = (perfil) => (req, res, next) =>
  req.usuario.perfil === perfil ? next() : res.status(403).json({ message: "Você não tem permissão para esta ação." });

module.exports = { router, exigeLogin, exigePerfil, ROTULO };
