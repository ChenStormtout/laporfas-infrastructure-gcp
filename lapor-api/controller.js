const db = require('./db');
const firestore = require('./firestore');

// ── LAPORAN ──────────────────────────────────────

// 1. Create laporan
exports.createLaporan = async (req, res) => {
  try {
    const { judul, deskripsi, kategori_id, foto_url, latitude, longitude } = req.body;
    const user_id = req.user.id;
    const [result] = await db.query(
      'INSERT INTO laporan (judul, deskripsi, kategori_id, foto_url, latitude, longitude, user_id) VALUES (?,?,?,?,?,?,?)',
      [judul, deskripsi, kategori_id, foto_url, latitude, longitude, user_id]
    );
    // Simpan ke Firestore
    await firestore.simpanDataGPS(result.insertId, { latitude, longitude, foto_url });
    await firestore.simpanGPSHistory(result.insertId, latitude, longitude);
    if (foto_url) await firestore.simpanFotoMetadata(result.insertId, foto_url, user_id);

    res.status(201).json({ id: result.insertId, message: 'Laporan berhasil dibuat' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 2. Read semua laporan
exports.getAllLaporan = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT l.*, k.nama as kategori, p.nama as petugas, u.nama as pelapor
      FROM laporan l
      LEFT JOIN kategori k ON l.kategori_id = k.id
      LEFT JOIN petugas p ON l.petugas_id = p.id
      LEFT JOIN users u ON l.user_id = u.id
      ORDER BY l.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 3. Read laporan by ID
exports.getLaporanById = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT l.*, k.nama as kategori, p.nama as petugas, u.nama as pelapor
      FROM laporan l
      LEFT JOIN kategori k ON l.kategori_id = k.id
      LEFT JOIN petugas p ON l.petugas_id = p.id
      LEFT JOIN users u ON l.user_id = u.id
      WHERE l.id = ?
    `, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Tidak ditemukan' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 4. Update status laporan
exports.updateStatus = async (req, res) => {
  try {
    const { status, petugas } = req.body;
    await db.query('UPDATE laporan SET status=? WHERE id=?', [status, req.params.id]);
    await firestore.updateStatusRealtime(req.params.id, status, petugas || 'dinas');
    res.json({ message: 'Status diperbarui' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 5. Delete laporan
exports.deleteLaporan = async (req, res) => {
  try {
    await db.query('DELETE FROM laporan WHERE id=?', [req.params.id]);
    res.json({ message: 'Laporan dihapus' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── KATEGORI ─────────────────────────────────────

// 6. Get semua kategori
exports.getAllKategori = async (req, res) => {
  const [rows] = await db.query('SELECT * FROM kategori');
  res.json(rows);
};

// 7. Create kategori
exports.createKategori = async (req, res) => {
  const { nama, deskripsi } = req.body;
  const [result] = await db.query('INSERT INTO kategori (nama, deskripsi) VALUES (?,?)', [nama, deskripsi]);
  res.status(201).json({ id: result.insertId });
};

// 8. Update kategori
exports.updateKategori = async (req, res) => {
  const { nama, deskripsi } = req.body;
  await db.query('UPDATE kategori SET nama=?, deskripsi=? WHERE id=?', [nama, deskripsi, req.params.id]);
  res.json({ message: 'Kategori diperbarui' });
};

// 9. Delete kategori
exports.deleteKategori = async (req, res) => {
  await db.query('DELETE FROM kategori WHERE id=?', [req.params.id]);
  res.json({ message: 'Kategori dihapus' });
};

// ── PETUGAS ──────────────────────────────────────

// 10. Get semua petugas
exports.getAllPetugas = async (req, res) => {
  const [rows] = await db.query('SELECT * FROM petugas');
  res.json(rows);
};

// 11. Create petugas
exports.createPetugas = async (req, res) => {
  const { nama, jabatan, telp } = req.body;
  const [result] = await db.query('INSERT INTO petugas (nama, jabatan, telp) VALUES (?,?,?)', [nama, jabatan, telp]);
  res.status(201).json({ id: result.insertId });
};

// 12. Update petugas
exports.updatePetugas = async (req, res) => {
  const { nama, jabatan, telp } = req.body;
  await db.query('UPDATE petugas SET nama=?, jabatan=?, telp=? WHERE id=?', [nama, jabatan, telp, req.params.id]);
  res.json({ message: 'Petugas diperbarui' });
};

// 13. Delete petugas
exports.deletePetugas = async (req, res) => {
  await db.query('DELETE FROM petugas WHERE id=?', [req.params.id]);
  res.json({ message: 'Petugas dihapus' });
};

// 14. Assign petugas ke laporan
exports.assignPetugas = async (req, res) => {
  const { petugas_id } = req.body;
  await db.query('UPDATE laporan SET petugas_id=? WHERE id=?', [petugas_id, req.params.id]);
  res.json({ message: 'Petugas di-assign' });
};

// 15. Rekap data dinas
exports.rekapData = async (req, res) => {
  try {
    const { bulan, tahun } = req.query;
    const b = bulan || new Date().getMonth() + 1;
    const t = tahun || new Date().getFullYear();
    const [rows] = await db.query(`
      SELECT
        COUNT(*) as total_laporan,
        SUM(status='Selesai') as total_selesai,
        SUM(status='Proses') as total_proses,
        SUM(status='Pending') as total_pending
      FROM laporan
      WHERE MONTH(created_at)=? AND YEAR(created_at)=?
    `, [b, t]);
    res.json({ bulan: b, tahun: t, ...rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── FIRESTORE ENDPOINTS ──────────────────────────

// 16. Get data realtime laporan
exports.getDataRealtime = async (req, res) => {
  const data = await firestore.getDataRealtime(req.params.id);
  if (!data) return res.status(404).json({ message: 'Tidak ditemukan' });
  res.json(data);
};

// 17. Tambah komentar
exports.tambahKomentar = async (req, res) => {
  const { nama, komentar } = req.body;
  await firestore.tambahKomentar(req.params.id, nama, komentar);
  res.json({ message: 'Komentar ditambahkan' });
};

// 18. Get komentar
exports.getKomentar = async (req, res) => {
  const data = await firestore.getKomentar(req.params.id);
  res.json(data);
};

// 19. Get notifikasi
exports.getNotifikasi = async (req, res) => {
  const data = await firestore.getNotifikasi(req.params.id);
  res.json(data);
};