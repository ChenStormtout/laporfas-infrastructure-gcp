require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { initDB } = require('./model');
const controller = require('./controller');
const { upload, uploadFoto } = require('./upload');
const { authMiddleware, dinasOnly } = require('./middleware');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// ── UPLOAD FOTO ───────────────────────────────────
app.post('/foto', authMiddleware, upload.single('foto'), uploadFoto);

// ── LAPORAN (warga & dinas) ───────────────────────
app.post('/laporan', authMiddleware, controller.createLaporan);
app.get('/laporan', authMiddleware, controller.getAllLaporan);
app.get('/laporan/:id', authMiddleware, controller.getLaporanById);
app.put('/laporan/:id/status', authMiddleware, dinasOnly, controller.updateStatus);
app.put('/laporan/:id/petugas', authMiddleware, dinasOnly, controller.assignPetugas);
app.delete('/laporan/:id', authMiddleware, dinasOnly, controller.deleteLaporan);

// ── KATEGORI ──────────────────────────────────────
app.get('/kategori', controller.getAllKategori);
app.post('/kategori', authMiddleware, dinasOnly, controller.createKategori);
app.put('/kategori/:id', authMiddleware, dinasOnly, controller.updateKategori);
app.delete('/kategori/:id', authMiddleware, dinasOnly, controller.deleteKategori);

// ── PETUGAS ───────────────────────────────────────
app.get('/petugas', authMiddleware, dinasOnly, controller.getAllPetugas);
app.post('/petugas', authMiddleware, dinasOnly, controller.createPetugas);
app.put('/petugas/:id', authMiddleware, dinasOnly, controller.updatePetugas);
app.delete('/petugas/:id', authMiddleware, dinasOnly, controller.deletePetugas);

// ── REKAP DINAS ───────────────────────────────────
app.get('/rekap', authMiddleware, dinasOnly, controller.rekapData);

// ── FIRESTORE REALTIME ────────────────────────────
app.get('/realtime/:id', authMiddleware, controller.getDataRealtime);
app.post('/realtime/:id/komentar', authMiddleware, controller.tambahKomentar);
app.get('/realtime/:id/komentar', authMiddleware, controller.getKomentar);
app.get('/realtime/:id/notifikasi', authMiddleware, controller.getNotifikasi);

// ── HEALTH ────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok' }));



const PORT = process.env.PORT || 8080;
initDB().then(() => app.listen(PORT, '0.0.0.0', () => console.log(`API port ${PORT}`)));