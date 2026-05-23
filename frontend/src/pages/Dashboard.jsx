import { useState, useEffect } from 'react';
import { API } from '../api';
import Navbar from '../components/Navbar';

export default function Dashboard() {
  const [laporan, setLaporan] = useState([]);
  const [petugas, setPetugas] = useState([]);
  const [rekap, setRekap] = useState(null);
  const [formPetugas, setFormPetugas] = useState({ nama: '', jabatan: '', telp: '' });

  // Ambil data dari API bawaanmu
  const fetchData = () => {
    API.get('/laporan').then(r => setLaporan(r.data)).catch(console.error);
    API.get('/petugas').then(r => setPetugas(r.data)).catch(console.error);
    API.get('/rekap').then(r => setRekap(r.data)).catch(console.error);
  };

  useEffect(() => {
    fetchData();
  }, []);

  // PERBAIKAN 1: Update status instan di layar (Optimistic Update)
  const updateStatus = async (id, status) => {
    const dataLama = [...laporan];
    try {
      // Ubah di layar dulu secara instan
      setLaporan(prev => prev.map(l => l.id === id ? { ...l, status } : l));
      
      // Kirim ke backend
      await API.put(`/laporan/${id}/status`, { status });
      
      // Segarkan rekap angka di atas
      API.get('/rekap').then(r => setRekap(r.data)).catch(console.error);
    } catch (error) {
      console.error(error);
      setLaporan(dataLama); // kembalikan jika gagal
      alert('Gagal memperbarui status');
    }
  };

  // PERBAIKAN 2: Assign petugas dipaksa jadi Number agar masuk ke MySQL INT
  const assignPetugas = async (id, petugas_id) => {
    try {
      const idPetugasAngka = petugas_id ? Number(petugas_id) : null;
      
      // Ubah di layar dulu secara instan
      setLaporan(prev => prev.map(l => l.id === id ? { ...l, petugas_id: idPetugasAngka } : l));
      
      await API.put(`/laporan/${id}/petugas`, { petugas_id: idPetugasAngka });
      
      // Ambil data ulang dari server untuk refresh join nama petugas terbaru
      API.get('/laporan').then(r => setLaporan(r.data)).catch(console.error);
    } catch (error) {
      console.error(error);
      alert('Gagal menugaskan petugas');
    }
  };

  const tambahPetugas = async (e) => {
    e.preventDefault();
    await API.post('/petugas', formPetugas);
    setFormPetugas({ nama: '', jabatan: '', telp: '' });
    const res = await API.get('/petugas');
    setPetugas(res.data);
  };

  // PERBAIKAN 3: Fungsi hapus laporan menggunakan endpoint backend asli
  const hapusLaporan = async (id) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus laporan ini?')) return;
    const dataLama = [...laporan];
    try {
      setLaporan(prev => prev.filter(l => l.id !== id));
      await API.delete(`/laporan/${id}`);
      API.get('/rekap').then(r => setRekap(r.data)).catch(console.error);
    } catch (error) {
      console.error(error);
      setLaporan(dataLama);
      alert('Gagal menghapus laporan');
    }
  };

  // PERBAIKAN 4: Fungsi hapus petugas menggunakan endpoint backend asli
  const hapusPetugas = async (id) => {
    if (!window.confirm('Hapus petugas ini dari daftar aktif?')) return;
    const dataLama = [...petugas];
    try {
      setPetugas(prev => prev.filter(p => p.id !== id));
      await API.delete(`/petugas/${id}`);
      API.get('/laporan').then(r => setLaporan(r.data)).catch(console.error);
    } catch (error) {
      console.error(error);
      setPetugas(dataLama);
      alert('Gagal menghapus petugas');
    }
  };

  const badgeClass = (s) => s === 'Selesai' ? 'badge badge-selesai' : s === 'Proses' ? 'badge badge-proses' : 'badge badge-pending';

  return (
    <div>
      <Navbar />
      <div style={{ maxWidth: 1200, margin: '32px auto', padding: '0 16px' }}>

        {rekap && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 24 }}>
            {[
              { label: 'Total', value: rekap.total_laporan, color: '#2563eb' },
              { label: 'Pending', value: rekap.total_pending, color: '#d97706' },
              { label: 'Proses', value: rekap.total_proses, color: '#3b82f6' },
              { label: 'Selesai', value: rekap.total_selesai, color: '#059669' },
            ].map(r => (
              <div key={r.label} className="card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 700, color: r.color }}>{r.value || 0}</div>
                <div style={{ fontSize: 13, color: '#6b7280' }}>{r.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* LAYOUT GRID UTAMA ASLI KAMU (1fr 300px) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 24 }}>
          
          {/* TABEL DAFTAR LAPORAN (Sisi Kiri) */}
          <div className="card">
            <h3 style={{ marginBottom: 16, fontSize: 18 }}>📋 Daftar Laporan Masuk</h3>
            <table>
              <thead>
                <tr>
                  <th>Detail Laporan</th>
                  <th>Foto</th>
                  <th>Lokasi</th>
                  <th>Petugas</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {laporan.map(l => (
                  <tr key={l.id}>
                    {/* FIX DESKRIPSI: Ditambahkan wordBreak agar teks deskripsi tidak memotong tabel */}
                    <td style={{ maxWidth: '240px', wordBreak: 'break-word' }}>
                      <strong>{l.judul}</strong><br/>
                      <span style={{ fontSize: 11, color: '#6b7280' }}>{l.deskripsi}</span><br/>
                      <span style={{ fontSize: 11, color: '#9ca3af' }}>{l.kategori}</span>
                    </td>
                    <td>{l.foto_url ? <img src={l.foto_url} style={{ width: 50, height: 40, objectFit: 'cover', borderRadius: 4 }} /> : '-'}</td>
                    <td style={{ fontSize: 11 }}>{l.latitude ? `${l.latitude}, ${l.longitude}` : '-'}</td>
                    <td>
                      <select style={{ fontSize: 12, padding: '4px', borderRadius: 4, border: '1px solid #d1d5db' }}
                        value={l.petugas_id || ''}
                        onChange={e => assignPetugas(l.id, e.target.value)}>
                        <option value="">Pilih</option>
                        {petugas.map(p => <option key={p.id} value={p.id}>{p.nama}</option>)}
                      </select>
                    </td>
                    <td>
                      <select className={badgeClass(l.status)}
                        style={{ border: 'none', borderRadius: 20, padding: '4px 8px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                        value={l.status} onChange={e => updateStatus(l.id, e.target.value)}>
                        <option value="Pending">Pending</option>
                        <option value="Proses">Proses</option>
                        <option value="Selesai">Selesai</option>
                      </select>
                    </td>
                    {/* TOMBOL HAPUS LAPORAN SESUAI TAMPILAN KAMU */}
                    <td style={{ textAlign: 'center' }}>
                      <button 
                        onClick={() => hapusLaporan(l.id)}
                        className="badge badge-pending" // Menggunakan class bawaanmu agar warna merah/orange senada
                        style={{ border: 'none', background: '#ef4444', color: 'white', padding: '6px 10px', borderRadius: 4, cursor: 'pointer', fontSize: 11 }}
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* MANAJEMEN PETUGAS (Sisi Kanan) */}
          <div className="card">
            <h3 style={{ marginBottom: 16, fontSize: 16 }}>👤 Manajemen Petugas</h3>
            <form onSubmit={tambahPetugas}>
              <input className="input" placeholder="Nama petugas" value={formPetugas.nama}
                onChange={e => setFormPetugas({...formPetugas, nama: e.target.value})} required />
              <input className="input" placeholder="Jabatan" value={formPetugas.jabatan}
                onChange={e => setFormPetugas({...formPetugas, jabatan: e.target.value})} />
              <input className="input" placeholder="No. Telp" value={formPetugas.telp}
                onChange={e => setFormPetugas({...formPetugas, telp: e.target.value})} />
              <button className="btn btn-primary" type="submit" style={{ width: '100%' }}>Tambah Petugas</button>
            </form>
            
            <div style={{ marginTop: 20 }}>
              <h4 style={{ fontSize: 13, color: '#4b5563', marginBottom: 8 }}>Daftar Petugas Aktif:</h4>
              {petugas.map(p => (
                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: 13 }}>
                  <div>
                    <strong>{p.nama}</strong><br/>
                    <span style={{ color: '#6b7280' }}>{p.jabatan} — {p.telp}</span>
                  </div>
                  {/* TOMBOL HAPUS PETUGAS SILANG */}
                  <button 
                    onClick={() => hapusPetugas(p.id)}
                    style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: 14, padding: '0 4px' }}
                    title="Hapus Petugas"
                  >
                    ❌
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}