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

module.exports = { listTurmas, createTurma };
