import { invoke } from '@tauri-apps/api/core';

export interface User {
  id: string;
  username: string;
  password_hash: string;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  amount_cents: number;
  category: string;
  note: string;
  transaction_date: string;
  is_income: boolean;
  created_at: string;
}

export interface CategoryStats {
  category: string;
  total_cents: number;
  count: number;
}

export interface Overview {
  total_income_cents: number;
  total_expense_cents: number;
  balance_cents: number;
  recent_transactions: Transaction[];
  top_expense_categories: CategoryStats[];
}

export async function register(username: string, password: string): Promise<User> {
  return invoke<User>('register', {
    input: { username, password },
  });
}

export async function login(username: string, password: string): Promise<User> {
  return invoke<User>('login', {
    input: { username, password },
  });
}

export async function createTransaction(
  userId: string,
  input: {
    amount_cents: number;
    category: string;
    note: string;
    transaction_date: string;
    is_income: boolean;
  },
): Promise<Transaction> {
  return invoke<Transaction>('create_transaction', {
    userId,
    input,
  });
}

export async function getTransactions(
  userId: string,
  limit?: number,
  offset?: number,
): Promise<Transaction[]> {
  return invoke<Transaction[]>('get_transactions', {
    userId,
    limit,
    offset,
  });
}

export async function getOverview(userId: string): Promise<Overview> {
  return invoke<Overview>('get_overview', {
    userId,
  });
}
