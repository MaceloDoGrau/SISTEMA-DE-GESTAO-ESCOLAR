const express = require('express');
const { listTurmas, createTurma } = require('../controllers/turmasController');
const { authRequired, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', authRequired, listTurmas);
router.post('/', authRequired, requireRole('professor'), createTurma);

module.exports = router;
