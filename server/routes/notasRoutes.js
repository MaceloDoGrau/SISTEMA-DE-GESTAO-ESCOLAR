const express = require('express');
const { listNotas, upsertNota } = require('../controllers/notasController');
const { authRequired, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', authRequired, listNotas);
router.post('/', authRequired, requireRole('professor'), upsertNota);

module.exports = router;
