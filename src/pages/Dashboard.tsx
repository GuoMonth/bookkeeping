import { useEffect, useState } from 'react';
import { getOverview, type Overview, type User } from '../api';
import { useNavigate } from '../hooks/useNavigate';

interface DashboardProps {
  user: User;
  onLogout: () => void;
}

function centsToYuan(cents: number) {
  return (cents / 100).toFixed(2);
}

export function Dashboard({ user, onLogout }: DashboardProps) {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { goTo } = useNavigate();

  useEffect(() => {
    getOverview(user.id)
      .then(setOverview)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, [user.id]);

  if (loading) return <div className="page">加载中...</div>;
  if (error) return <div className="page error">{error}</div>;
  if (!overview) return null;

  return (
    <div className="page dashboard">
      <header className="dashboard-header">
        <h1>记账簿</h1>
        <div className="header-actions">
          <span className="username">{user.username}</span>
          <button type="button" onClick={onLogout}>
            退出
          </button>
        </div>
      </header>

      <div className="summary-cards">
        <div className="card income">
          <span className="card-label">收入</span>
          <span className="card-value">¥{centsToYuan(overview.total_income_cents)}</span>
        </div>
        <div className="card expense">
          <span className="card-label">支出</span>
          <span className="card-value">¥{centsToYuan(overview.total_expense_cents)}</span>
        </div>
        <div className={`card balance ${overview.balance_cents >= 0 ? 'positive' : 'negative'}`}>
          <span className="card-label">结余</span>
          <span className="card-value">¥{centsToYuan(overview.balance_cents)}</span>
        </div>
      </div>

      {overview.top_expense_categories.length > 0 && (
        <section className="section">
          <h3>支出分类排行</h3>
          <ul className="category-list">
            {overview.top_expense_categories.map((cat) => (
              <li key={cat.category}>
                <span className="cat-name">{cat.category}</span>
                <span className="cat-amount">¥{centsToYuan(cat.total_cents)}</span>
                <span className="cat-count">{cat.count}笔</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="section">
        <h3>最近记录</h3>
        {overview.recent_transactions.length === 0 ? (
          <p className="empty">暂无记录</p>
        ) : (
          <ul className="transaction-list">
            {overview.recent_transactions.map((t) => (
              <li key={t.id} className={`tx-item ${t.is_income ? 'income' : 'expense'}`}>
                <span className="tx-category">{t.category}</span>
                <span className="tx-note">{t.note}</span>
                <span className="tx-amount">
                  {t.is_income ? '+' : '-'}¥{centsToYuan(t.amount_cents)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <nav className="bottom-nav">
        <button type="button" className="active">
          概览
        </button>
        <button type="button" onClick={() => goTo('add-transaction')}>
          记一笔
        </button>
        <button type="button" onClick={() => goTo('transactions')}>
          明细
        </button>
      </nav>
    </div>
  );
}
