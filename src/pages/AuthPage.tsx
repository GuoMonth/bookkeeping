import { useState } from 'react';

interface AuthPageProps {
  mode: 'login' | 'register';
  onSubmit: (username: string, password: string) => Promise<void>;
  error: string | null;
  onSwitch: () => void;
}

export function AuthPage({ mode, onSubmit, error, onSwitch }: AuthPageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(username, password);
    } catch {
      // error handled by parent
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <h1>记账簿</h1>
      <h2>{mode === 'login' ? '登录' : '注册'}</h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor="username">
          用户名
          <input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </label>
        <label htmlFor="password">
          密码
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={loading}>
          {loading ? '请稍候...' : mode === 'login' ? '登录' : '注册'}
        </button>
      </form>
      <p className="switch">
        {mode === 'login' ? (
          <>
            没有账号？{' '}
            <button type="button" className="link" onClick={onSwitch}>
              去注册
            </button>
          </>
        ) : (
          <>
            已有账号？{' '}
            <button type="button" className="link" onClick={onSwitch}>
              去登录
            </button>
          </>
        )}
      </p>
    </div>
  );
}
