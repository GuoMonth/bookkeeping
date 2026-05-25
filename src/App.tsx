import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './hooks/useAuth';
import type { Page } from './hooks/useNavigate';
import { AddTransaction } from './pages/AddTransaction';
import { AuthPage } from './pages/AuthPage';
import { Dashboard } from './pages/Dashboard';
import { TransactionList } from './pages/TransactionList';
import './App.css';

function App() {
  const [page, setPage] = useState<Page>('login');
  const { user, error, register, login, logout } = useAuth();

  useEffect(() => {
    const handler = (e: Event) => setPage((e as CustomEvent<Page>).detail);
    window.addEventListener('navigate', handler);
    return () => window.removeEventListener('navigate', handler);
  }, []);

  const handleLogin = useCallback(
    async (username: string, password: string) => {
      await login(username, password);
      setPage('dashboard');
    },
    [login],
  );

  const handleRegister = useCallback(
    async (username: string, password: string) => {
      await register(username, password);
      setPage('dashboard');
    },
    [register],
  );

  const handleLogout = useCallback(() => {
    logout();
    setPage('login');
  }, [logout]);

  if (!user) {
    if (page === 'register') {
      return (
        <AuthPage
          mode="register"
          onSubmit={handleRegister}
          error={error}
          onSwitch={() => setPage('login')}
        />
      );
    }
    return (
      <AuthPage
        mode="login"
        onSubmit={handleLogin}
        error={error}
        onSwitch={() => setPage('register')}
      />
    );
  }

  switch (page) {
    case 'add-transaction':
      return <AddTransaction user={user} />;
    case 'transactions':
      return <TransactionList user={user} />;
    default:
      return <Dashboard user={user} onLogout={handleLogout} />;
  }
}

export default App;
