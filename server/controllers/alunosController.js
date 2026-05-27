const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { formatUser } = require('../utils/formatUser');

async function listAlunos(req, res) {
  const [rows] = await pool.query(
    `SELECT u.id, u.username, u.role, u.nome, u.email, u.idade, u.turma_id, t.nome AS turma_nome,
            COUNT(n.id) AS total_notas
     FROM usuarios u
     LEFT JOIN turmas t ON t.id = u.turma_id
     LEFT JOIN notas n ON n.aluno_id = u.id
     WHERE u.role = 'aluno'
     GROUP BY u.id, u.username, u.role, u.nome, u.email, u.idade, u.turma_id, t.nome
     ORDER BY u.nome`
  );

  const alunos = rows.map((row) => ({
    ...formatUser(row),
    totalNotas: row.total_notas
  }));

  return res.json(alunos);
}

async function createAluno(req, res) {
  const { nome, email, idade, turmaId, username, senha } = req.body;

  if (!nome || !email || !idade || !turmaId || !username || !senha) {
    return res.status(400).json({ message: 'Preencha todos os campos obrigatórios.' });
  }

  const [turmaRows] = await pool.query('SELECT id FROM turmas WHERE id = :id', {
    id: turmaId
  });

  if (turmaRows.length === 0) {
    return res.status(400).json({ message: 'Turma não encontrada.' });
  }

  const [existing] = await pool.query(
    'SELECT id FROM usuarios WHERE username = :username',
    { username: username.trim() }
  );

  if (existing.length > 0) {
    return res.status(409).json({ message: 'Nome de usuário já existe.' });
  }

  const senhaHash = await bcrypt.hash(senha, 10);

  const [result] = await pool.query(
    `INSERT INTO usuarios (username, senha, role, nome, email, idade, turma_id)
     VALUES (:username, :senha, 'aluno', :nome, :email, :idade, :turmaId)`,
    {
      username: username.trim(),
      senha: senhaHash,
      nome: nome.trim(),
      email: email.trim(),
      idade: Number(idade),
      turmaId
    }
  );

  const [rows] = await pool.query(
    `SELECT u.id, u.username, u.role, u.nome, u.email, u.idade, u.turma_id, t.nome AS turma_nome
     FROM usuarios u
     LEFT JOIN turmas t ON t.id = u.turma_id
     WHERE u.id = :id`,
    { id: result.insertId }
  );

  return res.status(201).json(formatUser(rows[0]));
}

async function getMe(req, res) {
  const [rows] = await pool.query(
    `SELECT u.id, u.username, u.role, u.nome, u.email, u.idade, u.turma_id, t.nome AS turma_nome
     FROM usuarios u
     LEFT JOIN turmas t ON t.id = u.turma_id
     WHERE u.id = :id AND u.role = 'aluno'`,
    { id: req.user.id }
  );

  if (rows.length === 0) {
    return res.status(404).json({ message: 'Aluno não encontrado.' });
  }

  const user = formatUser(rows[0]);

  const [grades] = await pool.query(
    `SELECT disciplina AS subject, nota AS value
     FROM notas
     WHERE aluno_id = :alunoId
     ORDER BY disciplina`,
    { alunoId: req.user.id }
  );

  user.grades = grades.map((grade) => ({
    subject: grade.subject,
    value: Number(grade.value)
  }));

  return res.json(user);
}

async function getAlunoNotas(req, res) {
  const alunoId = Number(req.params.id);

  if (req.user.role === 'aluno' && req.user.id !== alunoId) {
    return res.status(403).json({ message: 'Acesso negado.' });
  }

  const [alunoRows] = await pool.query(
    `SELECT u.id, u.username, u.role, u.nome, u.email, u.idade, u.turma_id, t.nome AS turma_nome
     FROM usuarios u
     LEFT JOIN turmas t ON t.id = u.turma_id
     WHERE u.id = :id AND u.role = 'aluno'`,
    { id: alunoId }
  );

  if (alunoRows.length === 0) {
    return res.status(404).json({ message: 'Aluno não encontrado.' });
  }

  const [grades] = await pool.query(
    `SELECT id, disciplina, nota
     FROM notas
     WHERE aluno_id = :alunoId
     ORDER BY disciplina`,
    { alunoId }
  );

  return res.json({
    aluno: formatUser(alunoRows[0]),
    notas: grades.map((grade) => ({
      id: grade.id,
      disciplina: grade.disciplina,
      nota: Number(grade.nota)
    }))
  });
}

async function deleteAluno(req, res) {
  const alunoId = Number(req.params.id);

  const [existing] = await pool.query(
    'SELECT id FROM usuarios WHERE id = :id AND role = \'aluno\'',
    { id: alunoId }
  );

  if (existing.length === 0) {
    return res.status(404).json({ message: 'Aluno não encontrado.' });
  }

  await pool.query('DELETE FROM usuarios WHERE id = :id AND role = \'aluno\'', {
    id: alunoId
  });

  return res.status(204).send();
}

module.exports = { listAlunos, createAluno, getMe, getAlunoNotas, deleteAluno };
