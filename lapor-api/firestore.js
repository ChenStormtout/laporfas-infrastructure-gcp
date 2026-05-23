const { Firestore } = require('@google-cloud/firestore');
const db = new Firestore({ databaseId: 'lapor' });

// Collection 1: laporan_realtime — GPS + status
async function simpanDataGPS(laporanId, data) {
  await db.collection('laporan_realtime').doc(String(laporanId)).set({
    laporan_id: laporanId,
    latitude: data.latitude,
    longitude: data.longitude,
    foto_url: data.foto_url || '',
    status: 'Pending',
    updated_at: Firestore.Timestamp.now(),
  });
}

async function updateStatusRealtime(laporanId, status, petugas) {
  await db.collection('laporan_realtime').doc(String(laporanId)).update({
    status,
    petugas_update: petugas,
    updated_at: Firestore.Timestamp.now(),
  });
  // Otomatis tambah notifikasi
  await tambahNotifikasi(laporanId, `Status diperbarui: ${status}`);
}

async function getDataRealtime(laporanId) {
  const doc = await db.collection('laporan_realtime').doc(String(laporanId)).get();
  return doc.exists ? doc.data() : null;
}

// Collection 2: komentar
async function tambahKomentar(laporanId, nama, komentar) {
  await db.collection('komentar').add({
    laporan_id: laporanId,
    nama,
    komentar,
    waktu: Firestore.Timestamp.now(),
  });
}

async function getKomentar(laporanId) {
  const snap = await db.collection('komentar')
    .where('laporan_id', '==', Number(laporanId))
    .get();
  return snap.docs.map(d => d.data());
}

// Collection 3: notifikasi
async function tambahNotifikasi(laporanId, pesan) {
  await db.collection('notifikasi').add({
    laporan_id: laporanId,
    pesan,
    dibaca: false,
    waktu: Firestore.Timestamp.now(),
  });
}

async function getNotifikasi(laporanId) {
  const snap = await db.collection('notifikasi')
    .where('laporan_id', '==', Number(laporanId))
    .get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// Collection 4: gps_history
async function simpanGPSHistory(laporanId, lat, lng) {
  await db.collection('gps_history').add({
    laporan_id: laporanId,
    latitude: lat,
    longitude: lng,
    timestamp: Firestore.Timestamp.now(),
  });
}

// Collection 5: foto_metadata
async function simpanFotoMetadata(laporanId, fotoUrl, uploadedBy) {
  await db.collection('foto_metadata').add({
    laporan_id: laporanId,
    foto_url: fotoUrl,
    uploaded_by: uploadedBy,
    uploaded_at: Firestore.Timestamp.now(),
  });
}

module.exports = {
  simpanDataGPS, updateStatusRealtime, getDataRealtime,
  tambahKomentar, getKomentar,
  tambahNotifikasi, getNotifikasi,
  simpanGPSHistory, simpanFotoMetadata,
};