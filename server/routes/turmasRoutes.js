const express = require('express');
const { listTurmas, createTurma, deleteTurma, getTurmaNotas } = require('../controllers/turmasController');
const { authRequired, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', authRequired, listTurmas);
router.get('/:id/notas', authRequired, requireRole('professor'), getTurmaNotas);
router.post('/', authRequired, requireRole('professor'), createTurma);
router.delete('/:id', authRequired, requireRole('professor'), deleteTurma);

module.exports = router;
