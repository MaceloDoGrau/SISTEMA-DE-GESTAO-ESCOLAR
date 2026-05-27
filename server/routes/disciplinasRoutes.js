const express = require('express');
const {
  listDisciplinas,
  createDisciplina,
  deleteDisciplina
} = require('../controllers/disciplinasController');
const { authRequired, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', authRequired, listDisciplinas);
router.post('/', authRequired, requireRole('professor'), createDisciplina);
router.delete('/:id', authRequired, requireRole('professor'), deleteDisciplina);

module.exports = router;
