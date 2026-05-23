import { useState } from 'react';
import { AUTH } from '../api';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await AUTH.post('/auth/login', form);
      
      // 1. Simpan data response dasar ke localStorage
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('role', res.data.role);
      localStorage.setItem('nama', res.data.nama);

      // 2. Ekstrak payload id dari token JWT murni bawaan backend
      const base64Url = res.data.token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      
      const payloadObj = JSON.parse(jsonPayload);
      
      // 3. Kunci ID User ke localStorage agar tidak tertukar saat filter database
      localStorage.setItem('user_id', payloadObj.id);

      // Navigasi sesuai role masing-masing
      nav(res.data.role === 'dinas' ? '/dashboard' : '/laporan');
    } catch {
      setError('Email atau password salah');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #1d4ed8, #3b82f6)' }}>
      <div className="card" style={{ width: 380 }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 40 }}>🏙️</div>
          <h2 style={{ fontSize: 22, fontWeight: 700 }}>Lapor Fasilitas</h2>
          <p style={{ color: '#6b7280', fontSize: 14 }}>Masuk ke akun Anda</p>
        </div>
        {error && <div className="error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <input className="input" placeholder="Email" type="email"
            value={form.email} onChange={e => setForm({...form, email: e.target.value})} required />
          <input className="input" placeholder="Password" type="password"
            value={form.password} onChange={e => setForm({...form, password: e.target.value})} required />
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? 'Masuk...' : 'Masuk'}
          </button>
        </form>
        <p style={{ textAlign: 'center', marginTop: 16, fontSize: 14, color: '#6b7280' }}>
          Belum punya akun? <a href="/register" style={{ color: '#2563eb', fontWeight: 600 }}>Daftar</a>
        </p>
      </div>
    </div>
  );
}