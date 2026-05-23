import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard'; // Halaman Dinas
import LaporanWarga from './pages/LaporanWarga'; // Halaman Warga

// 1. Komponen Proteksi Khusus Dinas
function ProteksiDinas({ children }) {
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');

  if (!token) return <Navigate to="/login" replace />;
  if (role !== 'dinas') {
    // Jika warga nekat masuk ke /dashboard, paksa tendang ke halaman laporan warga
    return <Navigate to="/laporan" replace />;
  }
  return children;
}

// 2. Komponen Proteksi Khusus Warga
function ProteksiWarga({ children }) {
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');

  if (!token) return <Navigate to="/login" replace />;
  if (role === 'dinas') {
    // Jika dinas kesasar ke /laporan, paksa pindahkan ke dashboard dinas
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

export default function App() {
  return (
    <Router>
      <Routes>
        {/* Route Publik */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Route Dinas (Dikunci Ketat) */}
        <Route 
          path="/dashboard" 
          element={
            <ProteksiDinas>
              <Dashboard />
            </ProteksiDinas>
          } 
        />

        {/* Route Warga (Dikunci Ketat) */}
        <Route 
          path="/laporan" 
          element={
            <ProteksiWarga>
              <LaporanWarga />
            </ProteksiWarga>
          } 
        />

        {/* Jalur Default jika URL ngawur */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}