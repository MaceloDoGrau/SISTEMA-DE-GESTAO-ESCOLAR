const pool = require('../config/db');

async function ensureSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS disciplinas (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nome VARCHAR(100) NOT NULL UNIQUE,
      criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    INSERT IGNORE INTO disciplinas (nome)
    SELECT DISTINCT disciplina
    FROM notas
    WHERE disciplina IS NOT NULL AND disciplina <> ''
  `);
}

module.exports = { ensureSchema };
