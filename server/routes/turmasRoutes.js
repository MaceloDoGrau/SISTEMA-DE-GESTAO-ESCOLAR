const express = require('express');
const { listTurmas, createTurma, deleteTurma } = require('../controllers/turmasController');
const { authRequired, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', authRequired, listTurmas);
router.post('/', authRequired, requireRole('professor'), createTurma);
router.delete('/:id', authRequired, requireRole('professor'), deleteTurma);

module.exports = router;
