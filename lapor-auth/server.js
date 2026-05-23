const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const bodyParser = require('body-parser');
const mysql = require('mysql2/promise');
const { Connector } = require('@google-cloud/cloud-sql-connector');

const app = express();
app.use(cors({ origin: '*' }));
app.use(bodyParser.json());

const SECRET = process.env.JWT_SECRET || 'rahasia123';

async function startServer() {
  let db;

  if (process.env.INSTANCE_CONNECTION_NAME) {
    // Cloud Run: pakai Cloud SQL Connector
    const connector = new Connector();
    const clientOpts = await connector.getOptions({
      instanceConnectionName: process.env.INSTANCE_CONNECTION_NAME,
      ipType: 'PUBLIC',
    });
    db = await mysql.createPool({
      ...clientOpts,
      user: process.env.DB_USER,
      password: process.env.DB_PASS,
      database: process.env.DB_NAME,
    });
  } else {
    // Lokal: pakai IP biasa
    db = mysql.createPool({
      host: process.env.DB_HOST || '127.0.0.1',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASS || 'password',
      database: process.env.DB_NAME || 'lapor_db',
    });
  }

  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nama VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role ENUM('warga', 'dinas') DEFAULT 'warga',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log('DB siap');

  app.get('/', (req, res) => res.json({ service: 'lapor-auth', status: 'ok' }));

  app.post('/auth/register', async (req, res) => {
    try {
      const { nama, email, password, role } = req.body;
      const hash = await bcrypt.hash(password, 10);
      const [result] = await db.query(
        'INSERT INTO users (nama, email, password, role) VALUES (?, ?, ?, ?)',
        [nama, email, hash, role || 'warga']
      );
      res.status(201).json({ message: 'Registrasi berhasil', id: result.insertId });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
      if (rows.length === 0) return res.status(401).json({ message: 'Email tidak ditemukan' });
      const valid = await bcrypt.compare(password, rows[0].password);
      if (!valid) return res.status(401).json({ message: 'Password salah' });
      const token = jwt.sign({ id: rows[0].id, role: rows[0].role }, SECRET, { expiresIn: '24h' });
      res.json({ token, role: rows[0].role, nama: rows[0].nama });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/auth/verify', (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'Token tidak ada' });
    try {
      const decoded = jwt.verify(token, SECRET);
      res.json({ valid: true, user: decoded });
    } catch {
      res.status(401).json({ valid: false });
    }
  });

  app.get('/health', (req, res) => res.json({ status: 'ok' }));

  const PORT = process.env.PORT || 8080;
  app.listen(PORT, '0.0.0.0', () => console.log(`Auth service port ${PORT}`));
}

startServer().catch(err => {
  console.error('Gagal start server:', err);
  process.exit(1);
});