const pool = require('../config/db');

async function listNotas(req, res) {
  const { alunoId } = req.query;

  let query = `
    SELECT n.id, n.disciplina, n.nota, n.aluno_id, u.nome AS aluno_nome
    FROM notas n
    INNER JOIN usuarios u ON u.id = n.aluno_id
    WHERE u.role = 'aluno'
  `;
  const params = {};

  if (alunoId) {
    query += ' AND n.aluno_id = :alunoId';
    params.alunoId = Number(alunoId);
  }

  query += ' ORDER BY u.nome, n.disciplina';

  const [rows] = await pool.query(query, params);

  return res.json(
    rows.map((row) => ({
      id: row.id,
      alunoId: row.aluno_id,
      alunoNome: row.aluno_nome,
      disciplina: row.disciplina,
      nota: Number(row.nota)
    }))
  );
}

async function upsertNota(req, res) {
  const { alunoId, disciplina, nota } = req.body;

  if (!alunoId || !disciplina || nota === undefined || nota === null) {
    return res.status(400).json({ message: 'Aluno, disciplina e nota são obrigatórios.' });
  }

  const notaNumero = Number(nota);

  if (Number.isNaN(notaNumero) || notaNumero < 0 || notaNumero > 10) {
    return res.status(400).json({ message: 'Nota deve estar entre 0 e 10.' });
  }

  const [alunoRows] = await pool.query(
    "SELECT id FROM usuarios WHERE id = :id AND role = 'aluno'",
    { id: alunoId }
  );

  if (alunoRows.length === 0) {
    return res.status(404).json({ message: 'Aluno não encontrado.' });
  }

  const [disciplinaRows] = await pool.query(
    'SELECT id FROM disciplinas WHERE nome = :nome',
    { nome: disciplina.trim() }
  );

  if (disciplinaRows.length === 0) {
    return res.status(400).json({ message: 'Disciplina não encontrada. Cadastre-a antes de lançar notas.' });
  }

  await pool.query(
    `INSERT INTO notas (aluno_id, disciplina, nota)
     VALUES (:alunoId, :disciplina, :nota)
     ON DUPLICATE KEY UPDATE nota = VALUES(nota)`,
    {
      alunoId,
      disciplina: disciplina.trim(),
      nota: notaNumero
    }
  );

  const [rows] = await pool.query(
    `SELECT n.id, n.disciplina, n.nota, n.aluno_id, u.nome AS aluno_nome
     FROM notas n
     INNER JOIN usuarios u ON u.id = n.aluno_id
     WHERE n.aluno_id = :alunoId AND n.disciplina = :disciplina`,
    { alunoId, disciplina: disciplina.trim() }
  );

  const row = rows[0];

  return res.status(201).json({
    id: row.id,
    alunoId: row.aluno_id,
    alunoNome: row.aluno_nome,
    disciplina: row.disciplina,
    nota: Number(row.nota)
  });
}

module.exports = { listNotas, upsertNota };
