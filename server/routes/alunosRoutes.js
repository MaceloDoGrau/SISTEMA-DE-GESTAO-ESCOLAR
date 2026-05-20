const express = require('express');
const {
  listAlunos,
  createAluno,
  getMe,
  getAlunoNotas
} = require('../controllers/alunosController');
const { authRequired, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/me', authRequired, requireRole('aluno'), getMe);
router.get('/', authRequired, requireRole('professor'), listAlunos);
router.post('/', authRequired, requireRole('professor'), createAluno);
router.get('/:id/notas', authRequired, getAlunoNotas);

module.exports = router;
