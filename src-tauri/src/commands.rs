use argon2::{
    password_hash::{
        rand_core::OsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString,
    },
    Argon2,
};
use tauri::State;

use crate::db::Database;
use crate::models::{Overview, Transaction, User};

#[derive(Debug, serde::Deserialize)]
pub struct RegisterInput {
    pub username: String,
    pub password: String,
}

#[derive(Debug, serde::Deserialize)]
pub struct LoginInput {
    pub username: String,
    pub password: String,
}

#[derive(Debug, serde::Deserialize)]
pub struct CreateTransactionInput {
    pub amount_cents: i64,
    pub category: String,
    pub note: String,
    pub transaction_date: String,
    pub is_income: bool,
}

#[tauri::command]
#[allow(clippy::needless_pass_by_value)]
pub fn register(db: State<'_, Database>, input: RegisterInput) -> Result<User, String> {
    if input.username.trim().is_empty() {
        return Err("用户名不能为空".into());
    }
    if input.password.len() < 6 {
        return Err("密码至少6位".into());
    }

    match db.find_user_by_username(input.username.trim()) {
        Ok(Some(_)) => return Err("用户名已存在".into()),
        Err(e) => return Err(format!("数据库错误: {e}")),
        _ => {}
    }

    let salt = SaltString::generate(&mut OsRng);
    let argon2 = Argon2::default();
    let hash = argon2
        .hash_password(input.password.as_bytes(), &salt)
        .map_err(|e| format!("密码加密失败: {e}"))?
        .to_string();

    db.create_user(input.username.trim(), &hash)
        .map_err(|e| format!("创建用户失败: {e}"))
}

#[tauri::command]
#[allow(clippy::needless_pass_by_value)]
pub fn login(db: State<'_, Database>, input: LoginInput) -> Result<User, String> {
    let user = db
        .find_user_by_username(input.username.trim())
        .map_err(|e| format!("数据库错误: {e}"))?
        .ok_or_else(|| "用户名或密码错误".to_string())?;

    let parsed_hash =
        PasswordHash::new(&user.password_hash).map_err(|e| format!("密码解析错误: {e}"))?;

    Argon2::default()
        .verify_password(input.password.as_bytes(), &parsed_hash)
        .map_err(|_| "用户名或密码错误".to_string())?;

    Ok(user)
}

#[tauri::command]
#[allow(clippy::needless_pass_by_value)]
pub fn create_transaction(
    db: State<'_, Database>,
    user_id: String,
    input: CreateTransactionInput,
) -> Result<Transaction, String> {
    if input.amount_cents <= 0 {
        return Err("金额必须大于0".into());
    }
    if input.category.trim().is_empty() {
        return Err("分类不能为空".into());
    }

    db.create_transaction(
        &user_id,
        input.amount_cents,
        input.category.trim(),
        input.note.trim(),
        input.transaction_date.trim(),
        input.is_income,
    )
    .map_err(|e| format!("创建记录失败: {e}"))
}

#[tauri::command]
#[allow(clippy::needless_pass_by_value)]
pub fn get_transactions(
    db: State<'_, Database>,
    user_id: String,
    limit: Option<usize>,
    offset: Option<usize>,
) -> Result<Vec<Transaction>, String> {
    db.get_transactions(&user_id, limit.unwrap_or(50), offset.unwrap_or(0))
        .map_err(|e| format!("查询记录失败: {e}"))
}

#[tauri::command]
#[allow(clippy::needless_pass_by_value)]
pub fn get_overview(db: State<'_, Database>, user_id: String) -> Result<Overview, String> {
    db.get_overview(&user_id)
        .map_err(|e| format!("查询概览失败: {e}"))
}
