import { useState, useEffect } from 'react';
import { API } from '../api';
import Navbar from '../components/Navbar';

// Fungsi bantuan untuk membaca ID dari token JWT tanpa perlu install library tambahan
function getUserIdFromToken() {
  const token = localStorage.getItem('token');
  if (!token) return null;
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(jsonPayload).id; // Mengambil ID User dari payload JWT backend-mu
  } catch (e) {
    return null;
  }
}

export default function LaporanWarga() {
  const [laporan, setLaporan] = useState([]);
  const [kategori, setKategori] = useState([]);
  const [form, setForm] = useState({ judul: '', deskripsi: '', kategori_id: 1, latitude: '', longitude: '', foto_url: '' });
  const [foto, setFoto] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [laporanTerpilih, setLaporanTerpilih] = useState(null);
  const [komentarList, setKomentarList] = useState([]);
  const [inputKomentar, setInputKomentar] = useState('');

  const namaWarga = localStorage.getItem('nama');
  const currentUserId = getUserIdFromToken(); // Ambil ID asli user yang login

  const fetchLaporanSesuaiUser = () => {
    API.get('/laporan')
      .then(r => {
        // PERBAIKAN TOTAL: Filter menggunakan user_id murni dari database
        // Hanya tampilkan jika l.user_id di database COCOK dengan ID di token JWT user saat ini
        const milikSaya = r.data.filter(l => Number(l.user_id) === Number(currentUserId));
        setLaporan(milikSaya);
      })
      .catch(console.error);
  };

  useEffect(() => {
    fetchLaporanSesuaiUser();
    API.get('/kategori').then(r => setKategori(r.data)).catch(console.error);
    navigator.geolocation?.getCurrentPosition(pos => {
      setForm(f => ({ ...f, latitude: pos.coords.latitude.toFixed(6), longitude: pos.coords.longitude.toFixed(6) }));
    });
  }, []);

  const handleFoto = (e) => {
    const file = e.target.files[0];
    setFoto(file);
    setPreview(URL.createObjectURL(file));
  };

  const uploadFoto = async () => {
    if (!foto) return '';
    const fd = new FormData();
    fd.append('foto', foto);
    const res = await API.post('/foto', fd);
    return res.data.foto_url;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const foto_url = await uploadFoto();
      await API.post('/laporan', { ...form, foto_url });
      alert('Laporan berhasil dikirim!');
      setForm({ judul: '', deskripsi: '', kategori_id: 1, latitude: form.latitude, longitude: form.longitude, foto_url: '' });
      setFoto(null);
      setPreview(null);
      fetchLaporanSesuaiUser();
    } catch (err) {
      setError('Gagal: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const bukaDetailRealtime = async (laporId) => {
    try {
      setLaporanTerpilih(laporId);
      const resKomentar = await API.get(`/realtime/${laporId}/komentar`);
      setKomentarList(resKomentar.data || []);
    } catch (err) {
      console.error("Gagal memuat log realtime:", err);
    }
  };

  const kirimKomentarWarga = async (e) => {
    e.preventDefault();
    if (!inputKomentar.trim()) return;
    try {
      await API.post(`/realtime/${laporanTerpilled}/komentar`, {
        nama: namaWarga || 'Warga Anonymous',
        komentar: inputKomentar
      });
      setInputKomentar('');
      const resKomentar = await API.get(`/realtime/${laporanTerpilih}/komentar`);
      setKomentarList(resKomentar.data || []);
    } catch (err) {
      alert("Gagal mengirim komentar");
    }
  };

  const badgeClass = (s) => s === 'Selesai' ? 'badge badge-selesai' : s === 'Proses' ? 'badge badge-proses' : 'badge badge-pending';

  return (
    <div>
      <Navbar />
      <div style={{ maxWidth: 900, margin: '32px auto', padding: '0 16px' }}>
        
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ marginBottom: 16, fontSize: 18 }}>📋 Buat Laporan Baru</h3>
          {error && <div className="error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <input className="input" placeholder="Judul laporan" value={form.judul}
              onChange={e => setForm({...form, judul: e.target.value})} required />
            <textarea className="input" placeholder="Deskripsi kerusakan" value={form.deskripsi}
              onChange={e => setForm({...form, deskripsi: e.target.value})}
              rows={3} style={{ resize: 'vertical' }} />
            <select className="select" value={form.kategori_id}
              onChange={e => setForm({...form, kategori_id: e.target.value})}>
              {kategori.map(k => <option key={k.id} value={k.id}>{k.nama}</option>)}
            </select>

            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 13, color: '#6b7280', display: 'block', marginBottom: 6 }}>📷 Foto Kerusakan</label>
              <input type="file" accept="image/*" onChange={handleFoto} />
              {preview && <img src={preview} alt="preview" style={{ marginTop: 8, width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 8 }} />}
            </div>

            <div style={{ background: '#f0f9ff', padding: 12, borderRadius: 8, marginBottom: 12, fontSize: 13 }}>
              📍 GPS: {form.latitude ? `${form.latitude}, ${form.longitude}` : 'Mendeteksi lokasi...'}
            </div>

            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Mengirim...' : '📤 Kirim Laporan'}
            </button>
          </form>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: laporanTerpilih ? '1fr 320px' : '1fr', gap: 20 }}>
          
          <div className="card">
            <h3 style={{ marginBottom: 16, fontSize: 18 }}>📄 Laporan Saya</h3>
            <table>
              <thead>
                <tr><th>ID</th><th>Judul</th><th>Kategori</th><th>Lokasi</th><th>Foto</th><th>Status</th><th>Aksi</th></tr>
              </thead>
              <tbody>
                {laporan.map(l => (
                  <tr key={l.id}>
                    <td>{l.id}</td>
                    <td>{l.judul}</td>
                    <td>{l.kategori}</td>
                    <td style={{ fontSize: 12 }}>{l.latitude ? `${l.latitude}, ${l.longitude}` : '-'}</td>
                    <td>{l.foto_url ? <img src={l.foto_url} style={{ width: 50, height: 40, objectFit: 'cover', borderRadius: 4 }} /> : '-'}</td>
                    <td><span className={badgeClass(l.status)}>{l.status}</span></td>
                    <td>
                      <button 
                        onClick={() => bukaDetailRealtime(l.id)}
                        style={{ padding: '4px 8px', fontSize: 11, background: '#2563eb', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer' }}
                      >
                        👁️ Detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {laporanTerpilih && (
            <div className="card" style={{ background: '#fafafa', borderLeft: '3px solid #2563eb' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                <h4 style={{ margin: 0 }}>💬 Live Chat #{laporanTerpilih}</h4>
                <button onClick={() => setLaporanTerpilih(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}>✕</button>
              </div>
              
              <div style={{ height: 220, overflowY: 'auto', background: 'white', padding: 8, borderRadius: 6, border: '1px solid #e2e8f0', marginBottom: 12 }}>
                {komentarList.length === 0 ? (
                  <p style={{ color: '#9ca3af', fontSize: 12, textAlign: 'center', marginTop: 80 }}>Belum ada obrolan perbaikan.</p>
                ) : (
                  komentarList.map((k, idx) => (
                    <div key={idx} style={{ marginBottom: 8, fontSize: 12, borderBottom: '1px dashed #f1f5f9', paddingBottom: 4 }}>
                      <strong style={{ color: k.nama === namaWarga ? '#2563eb' : '#e11d48' }}>{k.nama}</strong>: 
                      <span style={{ marginLeft: 4, color: '#374151' }}>{k.komentar}</span>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={kirimKomentarWarga} style={{ display: 'flex', gap: 6 }}>
                <input 
                  type="text" 
                  className="input" 
                  placeholder="Tulis pesan..." 
                  value={inputKomentar} 
                  onChange={e => setInputKomentar(e.target.value)}
                  style={{ margin: 0, padding: '6px' }}
                />
                <button type="submit" style={{ padding: '0 12px', background: '#059669', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>Kirim</button>
              </form>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}