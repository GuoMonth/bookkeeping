import { useState } from 'react';
import { createTransaction, type User } from '../api';
import { useNavigate } from '../hooks/useNavigate';

const CATEGORIES = ['餐饮', '交通', '购物', '住房', '娱乐', '医疗', '教育', '工资', '其他'];

interface AddTransactionProps {
  user: User;
}

export function AddTransaction({ user }: AddTransactionProps) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0] ?? '其他');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [isIncome, setIsIncome] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const { goTo } = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountYuan = Number.parseFloat(amount);
    if (!amountYuan || amountYuan <= 0) {
      setError('请输入有效金额');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await createTransaction(user.id, {
        amount_cents: Math.round(amountYuan * 100),
        category,
        note,
        transaction_date: date,
        is_income: isIncome,
      });
      setSuccess(true);
      setAmount('');
      setNote('');
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page add-transaction">
      <header className="page-header">
        <button type="button" onClick={() => goTo('dashboard')}>
          ← 返回
        </button>
        <h2>记一笔</h2>
      </header>

      <form onSubmit={handleSubmit}>
        <div className="type-toggle">
          <button
            type="button"
            className={!isIncome ? 'active' : ''}
            onClick={() => setIsIncome(false)}
          >
            支出
          </button>
          <button
            type="button"
            className={isIncome ? 'active' : ''}
            onClick={() => setIsIncome(true)}
          >
            收入
          </button>
        </div>

        <label htmlFor="amount">
          金额 (元)
          <input
            id="amount"
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </label>

        <label htmlFor="category">
          分类
          <select id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label htmlFor="date">
          日期
          <input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </label>

        <label htmlFor="note">
          备注
          <input
            id="note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="选填"
          />
        </label>

        {error && <p className="error">{error}</p>}
        {success && <p className="success">记录成功！</p>}

        <button type="submit" disabled={loading}>
          {loading ? '保存中...' : '保存'}
        </button>
      </form>
    </div>
  );
}
