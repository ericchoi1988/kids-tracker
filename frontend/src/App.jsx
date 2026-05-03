import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import LoginPage from './pages/LoginPage.jsx';
import HomePage from './pages/HomePage.jsx';
import api from './lib/api.js';

export default function App() {
  const [authState, setAuthState] = useState('loading'); // loading | authed | guest

  useEffect(() => {
    const token = localStorage.getItem('kt_token');
    if (!token) {
      setAuthState('guest');
      return;
    }
    api
      .get('/auth/verify')
      .then(() => setAuthState('authed'))
      .catch(() => {
        localStorage.removeItem('kt_token');
        setAuthState('guest');
      });
  }, []);

  if (authState === 'loading') {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-2xl">🍼 正在準備中...</div>
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          authState === 'authed' ? (
            <Navigate to="/" replace />
          ) : (
            <LoginPage onLogin={() => setAuthState('authed')} />
          )
        }
      />
      <Route
        path="/*"
        element={
          authState === 'authed' ? (
            <HomePage onLogout={() => setAuthState('guest')} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
    </Routes>
  );
}
