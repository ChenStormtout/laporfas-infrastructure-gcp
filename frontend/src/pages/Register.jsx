import { useState } from 'react';
import { AUTH } from '../api';
import { useNavigate } from 'react-router-dom';

export default function Register() {
  const [form, setForm] = useState({ nama: '', email: '', password: '', role: 'warga' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await AUTH.post('/auth/register', form);
      alert('Registrasi berhasil!');
      nav('/login');
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #1d4ed8, #3b82f6)' }}>
      <div className="card" style={{ width: 380 }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 40 }}>📝</div>
          <h2 style={{ fontSize: 22, fontWeight: 700 }}>Buat Akun</h2>
          <p style={{ color: '#6b7280', fontSize: 14 }}>Daftar sebagai warga atau dinas</p>
        </div>
        {error && <div className="error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <input className="input" placeholder="Nama lengkap" value={form.nama}
            onChange={e => setForm({...form, nama: e.target.value})} />
          <input className="input" placeholder="Email" type="email" value={form.email}
            onChange={e => setForm({...form, email: e.target.value})} />
          <input className="input" placeholder="Password" type="password" value={form.password}
            onChange={e => setForm({...form, password: e.target.value})} />
          <select className="select" value={form.role}
            onChange={e => setForm({...form, role: e.target.value})}>
            <option value="warga">Warga</option>
            <option value="dinas">Dinas</option>
          </select>
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? 'Mendaftar...' : 'Daftar'}
          </button>
        </form>
        <p style={{ textAlign: 'center', marginTop: 16, fontSize: 14, color: '#6b7280' }}>
          Sudah punya akun? <a href="/login" style={{ color: '#2563eb', fontWeight: 600 }}>Masuk</a>
        </p>
      </div>
    </div>
  );
}