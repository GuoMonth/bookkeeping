use crate::models::{CategoryStats, Overview, Transaction, User};
use std::path::Path;
use std::sync::Mutex;

use rusqlite::{params, Connection, Result};

pub struct Database {
    pub conn: Mutex<Connection>,
}

impl Database {
    pub fn new(app_data_dir: &Path) -> Result<Self> {
        std::fs::create_dir_all(app_data_dir).ok();
        let db_path = app_data_dir.join("bookkeeping.db");
        let conn = Connection::open(db_path)?;
        let db = Self {
            conn: Mutex::new(conn),
        };
        db.migrate()?;
        Ok(db)
    }

    fn migrate(&self) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute_batch(
            "
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                username TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS transactions (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                amount_cents INTEGER NOT NULL,
                category TEXT NOT NULL,
                note TEXT NOT NULL DEFAULT '',
                transaction_date TEXT NOT NULL,
                is_income INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id)
            );

            CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
            CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(transaction_date);
            ",
        )?;
        drop(conn);
        Ok(())
    }

    // --- User operations ---

    pub fn create_user(&self, username: &str, password_hash: &str) -> Result<User> {
        let conn = self.conn.lock().unwrap();
        let id = uuid::Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();
        conn.execute(
            "INSERT INTO users (id, username, password_hash, created_at) VALUES (?1, ?2, ?3, ?4)",
            params![id, username, password_hash, now],
        )?;
        drop(conn);
        Ok(User {
            id,
            username: username.to_string(),
            password_hash: password_hash.to_string(),
            created_at: now,
        })
    }

    pub fn find_user_by_username(&self, username: &str) -> Result<Option<User>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, username, password_hash, created_at FROM users WHERE username = ?1",
        )?;
        let mut rows = stmt.query_map(params![username], |row| {
            Ok(User {
                id: row.get(0)?,
                username: row.get(1)?,
                password_hash: row.get(2)?,
                created_at: row.get(3)?,
            })
        })?;
        let result = match rows.next() {
            Some(user) => Ok(Some(user?)),
            None => Ok(None),
        };
        drop(rows);
        drop(stmt);
        drop(conn);
        result
    }

    // --- Transaction operations ---

    pub fn create_transaction(
        &self,
        user_id: &str,
        amount_cents: i64,
        category: &str,
        note: &str,
        transaction_date: &str,
        is_income: bool,
    ) -> Result<Transaction> {
        let conn = self.conn.lock().unwrap();
        let id = uuid::Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();
        conn.execute(
            "INSERT INTO transactions (id, user_id, amount_cents, category, note, transaction_date, is_income, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            params![id, user_id, amount_cents, category, note, transaction_date, i32::from(is_income), now],
        )?;
        drop(conn);
        Ok(Transaction {
            id,
            user_id: user_id.to_string(),
            amount_cents,
            category: category.to_string(),
            note: note.to_string(),
            transaction_date: transaction_date.to_string(),
            is_income,
            created_at: now,
        })
    }

    pub fn get_transactions(
        &self,
        user_id: &str,
        limit: usize,
        offset: usize,
    ) -> Result<Vec<Transaction>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, user_id, amount_cents, category, note, transaction_date, is_income, created_at
             FROM transactions WHERE user_id = ?1
             ORDER BY transaction_date DESC, created_at DESC
             LIMIT ?2 OFFSET ?3",
        )?;
        let rows = stmt.query_map(params![user_id, limit, offset], |row| {
            Ok(Transaction {
                id: row.get(0)?,
                user_id: row.get(1)?,
                amount_cents: row.get(2)?,
                category: row.get(3)?,
                note: row.get(4)?,
                transaction_date: row.get(5)?,
                is_income: row.get(6)?,
                created_at: row.get(7)?,
            })
        })?;
        let result: Result<Vec<Transaction>> = rows.collect();
        drop(stmt);
        drop(conn);
        result
    }

    pub fn get_overview(&self, user_id: &str) -> Result<Overview> {
        let conn = self.conn.lock().unwrap();

        let total_income_cents: i64 = conn.query_row(
            "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE user_id = ?1 AND is_income = 1",
            params![user_id],
            |row| row.get(0),
        )?;

        let total_expense_cents: i64 = conn.query_row(
            "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE user_id = ?1 AND is_income = 0",
            params![user_id],
            |row| row.get(0),
        )?;

        let mut stmt = conn.prepare(
            "SELECT id, user_id, amount_cents, category, note, transaction_date, is_income, created_at
             FROM transactions WHERE user_id = ?1
             ORDER BY transaction_date DESC, created_at DESC
             LIMIT 10",
        )?;
        let recent_transactions: Vec<Transaction> = stmt
            .query_map(params![user_id], |row| {
                Ok(Transaction {
                    id: row.get(0)?,
                    user_id: row.get(1)?,
                    amount_cents: row.get(2)?,
                    category: row.get(3)?,
                    note: row.get(4)?,
                    transaction_date: row.get(5)?,
                    is_income: row.get(6)?,
                    created_at: row.get(7)?,
                })
            })?
            .collect::<Result<Vec<_>>>()?;
        drop(stmt);

        let mut stmt = conn.prepare(
            "SELECT category, SUM(amount_cents) as total, COUNT(*) as cnt
             FROM transactions WHERE user_id = ?1 AND is_income = 0
             GROUP BY category ORDER BY total DESC LIMIT 5",
        )?;
        let top_expense_categories: Vec<CategoryStats> = stmt
            .query_map(params![user_id], |row| {
                Ok(CategoryStats {
                    category: row.get(0)?,
                    total_cents: row.get(1)?,
                    count: row.get(2)?,
                })
            })?
            .collect::<Result<Vec<_>>>()?;
        drop(stmt);
        drop(conn);

        Ok(Overview {
            total_income_cents,
            total_expense_cents,
            balance_cents: total_income_cents - total_expense_cents,
            recent_transactions,
            top_expense_categories,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn setup_db() -> Database {
        let dir = std::env::temp_dir().join(format!("bookkeeping_test_{}", uuid::Uuid::new_v4()));
        Database::new(&dir).expect("failed to create test db")
    }

    #[test]
    fn test_create_and_find_user() {
        let db = setup_db();
        let user = db.create_user("alice", "$argon2id$hash123").unwrap();
        assert_eq!(user.username, "alice");

        let found = db.find_user_by_username("alice").unwrap();
        assert!(found.is_some());
        assert_eq!(found.unwrap().username, "alice");

        let not_found = db.find_user_by_username("bob").unwrap();
        assert!(not_found.is_none());
    }

    #[test]
    fn test_duplicate_username() {
        let db = setup_db();
        db.create_user("alice", "hash1").unwrap();
        let result = db.create_user("alice", "hash2");
        assert!(result.is_err());
    }

    #[test]
    fn test_create_and_get_transactions() {
        let db = setup_db();
        let user = db.create_user("alice", "hash").unwrap();

        let t1 = db
            .create_transaction(&user.id, 5_000, "餐饮", "午餐", "2025-01-15", false)
            .unwrap();
        assert_eq!(t1.amount_cents, 5_000);
        assert!(!t1.is_income);

        let t2 = db
            .create_transaction(&user.id, 100_000, "工资", "1月工资", "2025-01-10", true)
            .unwrap();
        assert!(t2.is_income);

        let list = db.get_transactions(&user.id, 10, 0).unwrap();
        assert_eq!(list.len(), 2);
        assert_eq!(list[0].transaction_date, "2025-01-15");
        assert_eq!(list[1].transaction_date, "2025-01-10");
    }

    #[test]
    fn test_get_overview() {
        let db = setup_db();
        let user = db.create_user("alice", "hash").unwrap();

        db.create_transaction(&user.id, 200_000, "工资", "月薪", "2025-01-10", true)
            .unwrap();
        db.create_transaction(&user.id, 5_000, "餐饮", "午餐", "2025-01-15", false)
            .unwrap();
        db.create_transaction(&user.id, 3_000, "餐饮", "晚餐", "2025-01-16", false)
            .unwrap();
        db.create_transaction(&user.id, 20_000, "购物", "衣服", "2025-01-17", false)
            .unwrap();

        let overview = db.get_overview(&user.id).unwrap();
        assert_eq!(overview.total_income_cents, 200_000);
        assert_eq!(overview.total_expense_cents, 28_000);
        assert_eq!(overview.balance_cents, 172_000);
        assert_eq!(overview.recent_transactions.len(), 4);
        assert_eq!(overview.top_expense_categories[0].category, "购物");
        assert_eq!(overview.top_expense_categories[0].total_cents, 20_000);
        assert_eq!(overview.top_expense_categories[0].count, 1);
        assert_eq!(overview.top_expense_categories[1].category, "餐饮");
        assert_eq!(overview.top_expense_categories[1].total_cents, 8_000);
        assert_eq!(overview.top_expense_categories[1].count, 2);
    }

    #[test]
    fn test_empty_overview() {
        let db = setup_db();
        let user = db.create_user("alice", "hash").unwrap();
        let overview = db.get_overview(&user.id).unwrap();
        assert_eq!(overview.total_income_cents, 0);
        assert_eq!(overview.total_expense_cents, 0);
        assert_eq!(overview.balance_cents, 0);
        assert!(overview.recent_transactions.is_empty());
        assert!(overview.top_expense_categories.is_empty());
    }
}
