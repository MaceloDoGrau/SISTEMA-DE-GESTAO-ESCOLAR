function formatUser(row) {
  return {
    id: row.id,
    username: row.username,
    role: row.role,
    name: row.nome,
    email: row.email,
    age: row.idade,
    turma: row.turma_nome || null,
    turmaId: row.turma_id || null
  };
}

module.exports = { formatUser };
