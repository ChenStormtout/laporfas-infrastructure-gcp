import { useNavigate } from 'react-router-dom';

export default function Navbar() {
  const nav = useNavigate();
  const nama = localStorage.getItem('nama');
  const role = localStorage.getItem('role');

  const logout = () => {
    localStorage.clear();
    nav('/login');
  };

  return (
    <div className="navbar">
      <span>🏙️ Lapor Fasilitas</span>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        <span style={{ fontSize: 14 }}>{nama} ({role})</span>
        {role === 'dinas' && <a href="/dashboard">Dashboard</a>}
        {role === 'warga' && <a href="/laporan">Laporan</a>}
        <button onClick={logout} className="btn" style={{ background: 'rgba(255,255,255,0.2)', color: 'white', padding: '6px 14px' }}>Logout</button>
      </div>
    </div>
  );
}