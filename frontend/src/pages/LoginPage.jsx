import { useState } from 'react';
import { Lock, User as UserIcon, Eye, EyeOff } from 'lucide-react';
import api from '../lib/api.js';

export default function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { username: username.trim(), password });
      localStorage.setItem('kt_token', data.token);
      onLogin(data.user);
    } catch (err) {
      setError(err.response?.data?.error || '登入失敗，請再試一次');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="h-full flex items-center justify-center p-4">
      <div className="card w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-7xl mb-4">🧸</div>
          <h1 className="text-3xl mb-1">小寶貝日誌</h1>
          <p className="text-deepblue/60">記錄孩子每一天的可愛時刻</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-2 ml-2">
              <UserIcon className="inline w-4 h-4 mr-1" />
              帳號
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="input"
              placeholder="例如：mom"
              autoFocus
              required
              autoComplete="username"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 ml-2">
              <Lock className="inline w-4 h-4 mr-1" />
              密碼
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input pr-12"
                placeholder="請輸入密碼"
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-deepblue/50 hover:text-deepblue"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-coral/10 border-2 border-coral/30 text-coral px-4 py-2 rounded-2xl text-sm font-semibold text-center">
              {error}
            </div>
          )}

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? '正在進入...' : '進入日誌 ✨'}
          </button>

          <div className="text-xs text-deepblue/50 text-center pt-2">
            預設管理員：admin / admin1234（請於 .env 修改）
          </div>
        </form>
      </div>
    </div>
  );
}
