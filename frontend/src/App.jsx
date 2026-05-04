import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import LoginPage from './pages/LoginPage.jsx';
import HomePage from './pages/HomePage.jsx';
import api from './lib/api.js';
import { UserContext } from './lib/UserContext.jsx';

export default function App() {
  const [authState, setAuthState] = useState('loading'); // loading | authed | guest
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('kt_token');
    if (!token) {
      setAuthState('guest');
      return;
    }
    api
      .get('/auth/verify')
      .then((res) => {
        setUser(res.data.user || null);
        setAuthState('authed');
      })
      .catch(() => {
        localStorage.removeItem('kt_token');
        setAuthState('guest');
      });
  }, []);

  function handleLogin(u) {
    setUser(u);
    setAuthState('authed');
  }

  function handleLogout() {
    localStorage.removeItem('kt_token');
    setUser(null);
    setAuthState('guest');
  }

  if (authState === 'loading') {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-2xl">🍼 正在準備中...</div>
      </div>
    );
  }

  return (
    <UserContext.Provider value={user}>
      <Routes>
        <Route
          path="/login"
          element={
            authState === 'authed' ? (
              <Navigate to="/" replace />
            ) : (
              <LoginPage onLogin={handleLogin} />
            )
          }
        />
        <Route
          path="/*"
          element={
            authState === 'authed' ? (
              <HomePage onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
    </UserContext.Provider>
  );
}
