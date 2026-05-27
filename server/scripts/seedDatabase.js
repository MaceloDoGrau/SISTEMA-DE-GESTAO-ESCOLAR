const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function run() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  const schemaPath = path.join(__dirname, '../../database/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  await connection.query(schemaSql);

  await connection.changeUser({ database: process.env.DB_NAME || 'gestao_escolar' });

  const senhaHash = await bcrypt.hash('123', 10);

  await connection.query(
    `INSERT INTO turmas (nome, descricao) VALUES
      ('Turma A', 'Turma do ensino médio - manhã'),
      ('Turma B', 'Turma do ensino médio - tarde')
     ON DUPLICATE KEY UPDATE descricao = VALUES(descricao)`
  );

  const [turmaRows] = await connection.query(
    "SELECT id FROM turmas WHERE nome = 'Turma A' LIMIT 1"
  );
  const turmaId = turmaRows[0]?.id;

  await connection.query(
    `INSERT INTO disciplinas (nome) VALUES
      ('Matemática'),
      ('História')
     ON DUPLICATE KEY UPDATE nome = VALUES(nome)`
  );

  await connection.query(
    `INSERT IGNORE INTO disciplinas (nome)
     SELECT DISTINCT disciplina FROM notas`
  );

  await connection.query(
    `INSERT INTO usuarios (username, senha, role, nome, email, idade, turma_id) VALUES
      ('aluno1', ?, 'aluno', 'João Silva', 'joao.silva@escola.com', 16, ?),
      ('prof1', ?, 'professor', 'Profª Ana Costa', 'ana.costa@escola.com', NULL, NULL)
     ON DUPLICATE KEY UPDATE
      senha = VALUES(senha),
      nome = VALUES(nome),
      email = VALUES(email),
      idade = VALUES(idade),
      turma_id = VALUES(turma_id)`,
    [senhaHash, turmaId, senhaHash]
  );

  const [alunoRows] = await connection.query(
    "SELECT id FROM usuarios WHERE username = 'aluno1' LIMIT 1"
  );
  const alunoId = alunoRows[0]?.id;

  if (alunoId) {
    await connection.query(
      `INSERT INTO notas (aluno_id, disciplina, nota) VALUES
        (?, 'Matemática', 8.5),
        (?, 'História', 7.0)
       ON DUPLICATE KEY UPDATE nota = VALUES(nota)`,
      [alunoId, alunoId]
    );
  }

  await connection.end();
  console.log('Banco criado e dados de teste inseridos com sucesso.');
  console.log('Usuários: aluno1/123 e prof1/123');
}

run().catch((error) => {
  console.error('Erro ao popular o banco:', error.message);
  process.exit(1);
});
