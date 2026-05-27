const pool = require('../config/db');

async function listDisciplinas(req, res) {
  const [rows] = await pool.query(
    'SELECT id, nome, criado_em FROM disciplinas ORDER BY nome'
  );
  return res.json(rows);
}

async function createDisciplina(req, res) {
  const { nome } = req.body;

  if (!nome || !nome.trim()) {
    return res.status(400).json({ message: 'Nome da disciplina é obrigatório.' });
  }

  const nomeDisciplina = nome.trim();

  const [existing] = await pool.query(
    'SELECT id FROM disciplinas WHERE nome = :nome',
    { nome: nomeDisciplina }
  );

  if (existing.length > 0) {
    return res.status(409).json({ message: 'Disciplina já cadastrada.' });
  }

  const [result] = await pool.query(
    'INSERT INTO disciplinas (nome) VALUES (:nome)',
    { nome: nomeDisciplina }
  );

  const [rows] = await pool.query(
    'SELECT id, nome, criado_em FROM disciplinas WHERE id = :id',
    { id: result.insertId }
  );

  return res.status(201).json(rows[0]);
}

async function deleteDisciplina(req, res) {
  const disciplinaId = Number(req.params.id);

  const [existing] = await pool.query(
    'SELECT id, nome FROM disciplinas WHERE id = :id',
    { id: disciplinaId }
  );

  if (existing.length === 0) {
    return res.status(404).json({ message: 'Disciplina não encontrada.' });
  }

  const disciplinaNome = existing[0].nome;

  await pool.query('DELETE FROM notas WHERE disciplina = :nome', {
    nome: disciplinaNome
  });

  await pool.query('DELETE FROM disciplinas WHERE id = :id', {
    id: disciplinaId
  });

  return res.status(204).send();
}

module.exports = { listDisciplinas, createDisciplina, deleteDisciplina };
