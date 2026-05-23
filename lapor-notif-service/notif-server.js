const express = require('express');
const app = express();
app.use(express.json());

// Microservice ini HANYA urusan notifikasi
// Berkomunikasi via API dengan service lain

app.post('/notif/kirim', async (req, res) => {
  const { laporan_id, status_baru, pelapor_id } = req.body;

  // Simulasi kirim notifikasi (bisa integrasi FCM/WhatsApp)
  const notif = {
    laporan_id,
    pesan: `Laporan #${laporan_id} telah diperbarui menjadi: ${status_baru}`,
    waktu: new Date().toISOString(),
    terkirim: true,
  };

  console.log('Notifikasi terkirim:', notif);
  res.json(notif);
});

app.get('/health', (req, res) => res.json({ service: 'notif', status: 'ok' }));


const PORT = process.env.PORT || 8080;
app.listen(PORT, '0.0.0.0', () => console.log(`Notif service port ${PORT}`));