const db = require('./db');

async function initDB() {
  // Tabel 1: users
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

  // Tabel 2: kategori
  await db.query(`
    CREATE TABLE IF NOT EXISTS kategori (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nama VARCHAR(100) NOT NULL,
      deskripsi TEXT
    )
  `);

  // Tabel 3: petugas
  await db.query(`
    CREATE TABLE IF NOT EXISTS petugas (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nama VARCHAR(255) NOT NULL,
      jabatan VARCHAR(255),
      telp VARCHAR(20),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tabel 4: laporan
  await db.query(`
    CREATE TABLE IF NOT EXISTS laporan (
      id INT AUTO_INCREMENT PRIMARY KEY,
      judul VARCHAR(255) NOT NULL,
      deskripsi TEXT,
      kategori_id INT,
      status ENUM('Pending','Proses','Selesai') DEFAULT 'Pending',
      foto_url VARCHAR(500),
      latitude DECIMAL(10,8),
      longitude DECIMAL(11,8),
      petugas_id INT,
      user_id INT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (kategori_id) REFERENCES kategori(id),
      FOREIGN KEY (petugas_id) REFERENCES petugas(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Tabel 5: rekap_dinas
  await db.query(`
    CREATE TABLE IF NOT EXISTS rekap_dinas (
      id INT AUTO_INCREMENT PRIMARY KEY,
      bulan INT NOT NULL,
      tahun INT NOT NULL,
      total_laporan INT DEFAULT 0,
      total_selesai INT DEFAULT 0,
      total_proses INT DEFAULT 0,
      total_pending INT DEFAULT 0,
      generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Seed kategori awal
  await db.query(`
    INSERT IGNORE INTO kategori (id, nama, deskripsi) VALUES
    (1, 'Jalan', 'Kerusakan jalan raya'),
    (2, 'Lampu', 'Lampu penerangan mati'),
    (3, 'Taman', 'Kerusakan taman kota'),
    (4, 'Drainase', 'Saluran air tersumbat'),
    (5, 'Lainnya', 'Fasilitas umum lainnya')
  `);

  console.log('DB siap');
}

module.exports = { initDB };