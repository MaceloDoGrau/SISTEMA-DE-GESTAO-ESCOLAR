const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { formatUser } = require('../utils/formatUser');

async function login(req, res) {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Usuário e senha são obrigatórios.' });
  }

  const [rows] = await pool.query(
    `SELECT u.id, u.username, u.senha, u.role, u.nome, u.email, u.idade, u.turma_id, t.nome AS turma_nome
     FROM usuarios u
     LEFT JOIN turmas t ON t.id = u.turma_id
     WHERE u.username = :username`,
    { username: username.trim() }
  );

  if (rows.length === 0) {
    return res.status(401).json({ message: 'Usuário ou senha inválidos.' });
  }

  const user = rows[0];
  const senhaValida = await bcrypt.compare(password, user.senha);

  if (!senhaValida) {
    return res.status(401).json({ message: 'Usuário ou senha inválidos.' });
  }

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );

  const formatted = formatUser(user);

  if (user.role === 'aluno') {
    const [grades] = await pool.query(
      `SELECT disciplina AS subject, nota AS value
       FROM notas
       WHERE aluno_id = :alunoId
       ORDER BY disciplina`,
      { alunoId: user.id }
    );
    formatted.grades = grades.map((grade) => ({
      subject: grade.subject,
      value: Number(grade.value)
    }));
  }

  return res.json({ token, user: formatted });
}

module.exports = { login };
