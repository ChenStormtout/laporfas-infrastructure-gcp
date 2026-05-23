const { Storage } = require('@google-cloud/storage');
const multer = require('multer');

const storage = new Storage();
const BUCKET = process.env.BUCKET_NAME || 'laporan-foto-bucket';
const upload = multer({ storage: multer.memoryStorage() });

async function uploadFoto(req, res) {
  try {
    if (!req.file) return res.status(400).json({ message: 'Tidak ada file' });
    const fileName = `laporan/${Date.now()}-${req.file.originalname}`;
    const file = storage.bucket(BUCKET).file(fileName);
    await file.save(req.file.buffer, { contentType: req.file.mimetype, public: true });
    const publicUrl = `https://storage.googleapis.com/${BUCKET}/${fileName}`;
    res.json({ foto_url: publicUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { upload, uploadFoto };