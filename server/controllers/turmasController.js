const pool = require('../config/db');

async function listTurmas(req, res) {
  const [rows] = await pool.query(
    'SELECT id, nome, descricao, criado_em FROM turmas ORDER BY nome'
  );
  return res.json(rows);
}

async function createTurma(req, res) {
  const { nome, descricao } = req.body;

  if (!nome || !nome.trim()) {
    return res.status(400).json({ message: 'Nome da turma é obrigatório.' });
  }

  const [result] = await pool.query(
    'INSERT INTO turmas (nome, descricao) VALUES (:nome, :descricao)',
    { nome: nome.trim(), descricao: descricao?.trim() || null }
  );

  const [rows] = await pool.query(
    'SELECT id, nome, descricao, criado_em FROM turmas WHERE id = :id',
    { id: result.insertId }
  );

  return res.status(201).json(rows[0]);
}

async function deleteTurma(req, res) {
  const turmaId = Number(req.params.id);

  const [existing] = await pool.query('SELECT id FROM turmas WHERE id = :id', {
    id: turmaId
  });

  if (existing.length === 0) {
    return res.status(404).json({ message: 'Turma não encontrada.' });
  }

  await pool.query('DELETE FROM turmas WHERE id = :id', { id: turmaId });
  return res.status(204).send();
}

async function getTurmaNotas(req, res) {
  const turmaId = Number(req.params.id);

  const [turmaRows] = await pool.query(
    'SELECT id, nome, descricao FROM turmas WHERE id = :id',
    { id: turmaId }
  );

  if (turmaRows.length === 0) {
    return res.status(404).json({ message: 'Turma não encontrada.' });
  }

  const [rows] = await pool.query(
    `SELECT u.id AS aluno_id, u.nome AS aluno_nome, n.disciplina, n.nota
     FROM usuarios u
     LEFT JOIN notas n ON n.aluno_id = u.id
     WHERE u.role = 'aluno' AND u.turma_id = :turmaId
     ORDER BY u.nome, n.disciplina`,
    { turmaId }
  );

  let disciplinas = [];

  try {
    const [disciplinaRows] = await pool.query(
      'SELECT nome FROM disciplinas ORDER BY nome'
    );
    disciplinas = disciplinaRows.map((row) => row.nome);
  } catch {
    disciplinas = [];
  }

  if (disciplinas.length === 0) {
    const [notaDisciplinas] = await pool.query(
      `SELECT DISTINCT n.disciplina AS nome
       FROM notas n
       INNER JOIN usuarios u ON u.id = n.aluno_id
       WHERE u.turma_id = :turmaId
       ORDER BY n.disciplina`,
      { turmaId }
    );
    disciplinas = notaDisciplinas.map((row) => row.nome);
  }
  const alunosMap = new Map();

  rows.forEach((row) => {
    if (!alunosMap.has(row.aluno_id)) {
      alunosMap.set(row.aluno_id, {
        id: row.aluno_id,
        nome: row.aluno_nome,
        notas: {}
      });
    }

    if (row.disciplina) {
      alunosMap.get(row.aluno_id).notas[row.disciplina] = Number(row.nota);
    }
  });

  const alunos = [...alunosMap.values()];

  return res.json({
    turma: turmaRows[0],
    disciplinas: disciplinas.sort((a, b) => a.localeCompare(b, 'pt-BR')),
    alunos
  });
}

module.exports = { listTurmas, createTurma, deleteTurma, getTurmaNotas };
