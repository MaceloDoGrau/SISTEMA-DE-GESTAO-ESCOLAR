#!/bin/sh
set -e

echo "Aguardando MySQL em ${DB_HOST}:${DB_PORT}..."

until node -e "
const mysql = require('mysql2/promise');
mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD
})
  .then((connection) => connection.end())
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
" >/dev/null 2>&1; do
  sleep 2
done

echo "MySQL disponivel. Preparando banco de dados..."
npm run seed

echo "Iniciando aplicacao..."
exec "$@"
