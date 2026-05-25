import { useEffect, useState } from 'react';
import { getTransactions, type Transaction, type User } from '../api';
import { useNavigate } from '../hooks/useNavigate';

interface TransactionListProps {
  user: User;
}

function centsToYuan(cents: number) {
  return (cents / 100).toFixed(2);
}

export function TransactionList({ user }: TransactionListProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { goTo } = useNavigate();

  useEffect(() => {
    getTransactions(user.id, 100, 0)
      .then(setTransactions)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, [user.id]);

  return (
    <div className="page transaction-list">
      <header className="page-header">
        <button type="button" onClick={() => goTo('dashboard')}>
          ← 返回
        </button>
        <h2>明细</h2>
      </header>

      {loading && <p>加载中...</p>}
      {error && <p className="error">{error}</p>}

      {!loading && transactions.length === 0 && <p className="empty">暂无记录，去记一笔吧</p>}

      <ul className="transaction-list">
        {transactions.map((t) => (
          <li key={t.id} className={`tx-item ${t.is_income ? 'income' : 'expense'}`}>
            <div className="tx-left">
              <span className="tx-category">{t.category}</span>
              <span className="tx-note">{t.note}</span>
              <span className="tx-date">{t.transaction_date}</span>
            </div>
            <span className="tx-amount">
              {t.is_income ? '+' : '-'}¥{centsToYuan(t.amount_cents)}
            </span>
          </li>
        ))}
      </ul>

      <nav className="bottom-nav">
        <button type="button" onClick={() => goTo('dashboard')}>
          概览
        </button>
        <button type="button" onClick={() => goTo('add-transaction')}>
          记一笔
        </button>
        <button type="button" className="active">
          明细
        </button>
      </nav>
    </div>
  );
}
