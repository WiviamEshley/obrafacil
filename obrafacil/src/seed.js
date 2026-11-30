// Popula o banco com dados iniciais (só quando ele está vazio).
//   - automático: o server.js chama seedSeVazio() ao iniciar
//   - recomeçar do zero:  npm run reset-db   (APAGA todos os dados!)
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");

const CATEGORIAS = ["Educação", "Saúde", "Infraestrutura", "Urbanismo", "Esporte", "Saneamento"];
const MUNICIPIOS = ["Recife", "Olinda", "Jaboatão dos Guararapes", "Paulista", "Camaragibe"];

// Usuário inicial. TROQUE a senha depois do primeiro acesso!
const ADMIN = { nome: "Gestor Municipal", email: "admin@obrafacil.gov.br", cpf: "52998224725", senha: "admin123", perfil: "administrador" };

const OBRAS = [
  { nome: "Reforma da Escola Municipal Santa Luzia", descricao: "Reforma completa da estrutura, troca do telhado, revisão elétrica e hidráulica e adequação de acessibilidade em 12 salas de aula.", categoria: "Educação", status: "andamento", bairro: "Boa Viagem", municipio: "Recife", responsavel: "Eng. Carlos Mendonça", orgao: "Secretaria Municipal de Educação", empresa: "Construtora Nordeste Ltda.", inicio: "2026-05-04", previsao: "2026-12-13", orcamento: 850000, executado: 612000, progresso: 68, destaque: 1 },
  { nome: "Construção da Unidade de Saúde da Várzea", descricao: "Construção de unidade básica de saúde com 6 consultórios, sala de vacinas, farmácia e recepção.", categoria: "Saúde", status: "atrasada", bairro: "Várzea", municipio: "Recife", responsavel: "Eng. Ana Paula Ferreira", orgao: "Secretaria Municipal de Saúde", empresa: "Edificar Engenharia S.A.", inicio: "2026-02-10", previsao: "2026-10-30", orcamento: 1200000, executado: 540000, progresso: 41, destaque: 0 },
  { nome: "Requalificação da Praça da Matriz", descricao: "Novo piso, iluminação em LED, paisagismo, mobiliário urbano e área de convivência para idosos.", categoria: "Urbanismo", status: "andamento", bairro: "Centro", municipio: "Recife", responsavel: "Arq. Renata Souza", orgao: "Secretaria de Desenvolvimento Urbano", empresa: "Urbana Obras e Paisagismo", inicio: "2026-07-20", previsao: "2026-12-08", orcamento: 430000, executado: 258000, progresso: 60, destaque: 1 },
  { nome: "Pavimentação Asfáltica da Avenida Beira-Rio", descricao: "Pavimentação asfáltica com drenagem pluvial, calçadas acessíveis e sinalização horizontal em 2,4 km de via.", categoria: "Infraestrutura", status: "concluida", bairro: "Boa Viagem", municipio: "Recife", responsavel: "Eng. José Luiz Alves", orgao: "Secretaria de Obras Públicas", empresa: "Pavimentar Serviços e Obras Ltda", inicio: "2026-05-15", previsao: "2026-08-30", conclusaoReal: "2026-08-28", orcamento: 670000, executado: 670000, progresso: 100, destaque: 0 },
  { nome: "Ampliação do Centro Esportivo do Ibura", descricao: "Construção de quadra coberta, vestiários e arquibancada, com reforma da pista de atletismo.", categoria: "Esporte", status: "andamento", bairro: "Ibura", municipio: "Recife", responsavel: "Eng. Marcelo Vieira", orgao: "Secretaria de Esportes", empresa: "Arena Construções Ltda.", inicio: "2026-10-05", previsao: "2027-02-28", orcamento: 980000, executado: 98000, progresso: 10, destaque: 1 },
  { nome: "Ampliação da Rede de Esgoto de Peixinhos", descricao: "Ampliação da rede coletora de esgoto e ligações domiciliares em 18 ruas do bairro.", categoria: "Saneamento", status: "planejada", bairro: "Peixinhos", municipio: "Olinda", responsavel: "Eng. Patrícia Lima", orgao: "Secretaria de Saneamento", empresa: "Hidrosul Saneamento Ltda.", inicio: "2027-02-01", previsao: "2027-06-30", orcamento: 1500000, executado: 0, progresso: 0, destaque: 0 },
];

function seed(db) {
  const insertSeed = db.transaction(() => {
    CATEGORIAS.forEach((n) => db.prepare("INSERT OR IGNORE INTO categorias (nome) VALUES (?)").run(n));
    MUNICIPIOS.forEach((n) => db.prepare("INSERT OR IGNORE INTO municipios (nome) VALUES (?)").run(n));

    db.prepare("INSERT INTO usuarios (nome, email, cpf, senha_hash, perfil) VALUES (?, ?, ?, ?, ?)")
      .run(ADMIN.nome, ADMIN.email, ADMIN.cpf, bcrypt.hashSync(ADMIN.senha, 10), ADMIN.perfil);

    const idDe = (tabela, nome) => db.prepare(`SELECT id FROM ${tabela} WHERE nome = ?`).get(nome).id;
    const achaOuCria = (tabela, nome) => {
      db.prepare(`INSERT OR IGNORE INTO ${tabela} (nome) VALUES (?)`).run(nome);
      return idDe(tabela, nome);
    };

    OBRAS.forEach((o, i) => {
      const codigo = "OBR" + String(i + 1).padStart(3, "0");
      const { lastInsertRowid: id } = db.prepare(`
        INSERT INTO obras (codigo, nome, descricao, categoria_id, municipio_id, bairro, orgao, responsavel_id, empresa_id, status, progresso_fisico, destaque)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(codigo, o.nome, o.descricao, idDe("categorias", o.categoria), idDe("municipios", o.municipio), o.bairro, o.orgao,
             achaOuCria("responsaveis", o.responsavel), achaOuCria("empresas", o.empresa), o.status, o.progresso, o.destaque);

      db.prepare("INSERT INTO orcamentos (obra_id, valor_previsto, valor_executado) VALUES (?, ?, ?)").run(id, o.orcamento, o.executado);
      db.prepare("INSERT INTO cronogramas (obra_id, data_inicio, previsao_conclusao, data_conclusao_real) VALUES (?, ?, ?, ?)")
        .run(id, o.inicio, o.previsao, o.conclusaoReal || null);
      db.prepare("INSERT INTO historico_progresso (obra_id, status, progresso_fisico, valor_executado, observacao) VALUES (?, ?, ?, ?, ?)")
        .run(id, o.status, o.progresso, o.executado, "Carga inicial");
    });
  });
  insertSeed();
}

// Só popula se ainda não existir nenhum usuário/obra
function seedSeVazio(db) {
  const vazio = db.prepare("SELECT (SELECT COUNT(*) FROM usuarios) + (SELECT COUNT(*) FROM obras) AS n").get().n === 0;
  if (vazio) {
    seed(db);
    console.log("Banco criado com dados iniciais.");
    console.log(`Login inicial: ${ADMIN.email} (ou CPF ${ADMIN.cpf}) | senha: ${ADMIN.senha}`);
  }
}

module.exports = { seedSeVazio };

// npm run reset-db  -> apaga o arquivo do banco e recria com os dados iniciais
if (require.main === module) {
  if (!process.argv.includes("--reset")) {
    console.log("Use: npm run reset-db  (apaga todos os dados e recria o banco)");
    process.exit(0);
  }
  const dir = path.join(__dirname, "..", "database");
  ["obrafacil.db", "obrafacil.db-shm", "obrafacil.db-wal"].forEach((f) => fs.rmSync(path.join(dir, f), { force: true }));
  const db = require("./db");
  seedSeVazio(db);
  db.close();
}
