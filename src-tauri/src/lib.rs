use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::sync::Mutex;
use tauri::{AppHandle, Manager, State};

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Transaction {
    id: i64,
    title: String,
    amount: f64,
    category: String,
    date: String,
    #[serde(rename = "type")]
    transaction_type: String, // "income" or "expense"
}

#[derive(Serialize, Deserialize)]
struct BackupData {
    format_version: u32,
    exported_at: String,
    transactions: Vec<Transaction>,
    categories: Vec<String>,
}

pub struct DbState {
    db: Mutex<Connection>,
}

#[tauri::command]
fn list(state: State<DbState>) -> Result<Vec<Transaction>, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    load_transactions(&db)
}

fn load_transactions(db: &Connection) -> Result<Vec<Transaction>, String> {
    let mut stmt = db
        .prepare("SELECT id, title, amount, category, date, type FROM transactions ORDER BY date DESC, id DESC")
        .map_err(|e| e.to_string())?;

    let transactions = stmt
        .query_map([], |row| {
            Ok(Transaction {
                id: row.get(0)?,
                title: row.get(1)?,
                amount: row.get(2)?,
                category: row.get(3)?,
                date: row.get(4)?,
                transaction_type: row.get(5)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<Transaction>, _>>()
        .map_err(|e| e.to_string())?;

    Ok(transactions)
}

fn load_categories(db: &Connection) -> Result<Vec<String>, String> {
    let mut stmt = db
        .prepare("SELECT name FROM categories ORDER BY name ASC")
        .map_err(|e| e.to_string())?;
    let categories = stmt
        .query_map([], |row| row.get(0))
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<String>, _>>()
        .map_err(|e| e.to_string())?;
    Ok(categories)
}

#[tauri::command]
fn export_backup(state: State<DbState>, path: String) -> Result<(), String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let backup = BackupData {
        format_version: 1,
        exported_at: chrono::Utc::now().to_rfc3339(),
        transactions: load_transactions(&db)?,
        categories: load_categories(&db)?,
    };
    let contents = serde_json::to_string_pretty(&backup).map_err(|e| e.to_string())?;
    std::fs::write(path, contents).map_err(|e| e.to_string())
}

#[tauri::command]
fn export_csv(state: State<DbState>, path: String) -> Result<(), String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let transactions = load_transactions(&db)?;
    let mut contents = String::from("ID,Title,Amount,Category,Date,Type\n");
    for transaction in transactions {
        let fields = [
            transaction.id.to_string(),
            transaction.title,
            transaction.amount.to_string(),
            transaction.category,
            transaction.date,
            transaction.transaction_type,
        ];
        let row = fields
            .iter()
            .map(|field| format!("\"{}\"", field.replace('"', "\"\"")))
            .collect::<Vec<_>>()
            .join(",");
        contents.push_str(&row);
        contents.push('\n');
    }
    std::fs::write(path, contents).map_err(|e| e.to_string())
}

#[tauri::command]
fn import_backup(state: State<DbState>, path: String) -> Result<(), String> {
    let contents = std::fs::read_to_string(path).map_err(|e| e.to_string())?;
    let backup: BackupData = serde_json::from_str(&contents).map_err(|e| e.to_string())?;
    let mut db = state.db.lock().map_err(|e| e.to_string())?;
    import_backup_data(&mut db, backup)
}

fn import_backup_data(db: &mut Connection, backup: BackupData) -> Result<(), String> {
    if backup.format_version != 1 {
        return Err(format!(
            "Unsupported backup format version: {}",
            backup.format_version
        ));
    }

    let mut categories = backup
        .categories
        .into_iter()
        .map(|name| name.trim().to_owned())
        .filter(|name| !name.is_empty())
        .collect::<HashSet<_>>();
    let mut transaction_ids = HashSet::new();
    for transaction in &backup.transactions {
        if transaction.id <= 0 || !transaction_ids.insert(transaction.id) {
            return Err("Backup contains an invalid or duplicate transaction ID".to_owned());
        }
        if transaction.title.trim().is_empty()
            || transaction.category.trim().is_empty()
            || !transaction.amount.is_finite()
            || transaction.amount < 0.0
            || !matches!(transaction.transaction_type.as_str(), "income" | "expense")
            || chrono::NaiveDate::parse_from_str(&transaction.date, "%Y-%m-%d").is_err()
        {
            return Err(format!(
                "Backup contains an invalid transaction (ID {})",
                transaction.id
            ));
        }
        categories.insert(transaction.category.trim().to_owned());
    }

    let db_transaction = db.transaction().map_err(|e| e.to_string())?;
    db_transaction
        .execute("DELETE FROM transactions", [])
        .map_err(|e| e.to_string())?;
    db_transaction
        .execute("DELETE FROM categories", [])
        .map_err(|e| e.to_string())?;

    for category in categories {
        db_transaction
            .execute(
                "INSERT INTO categories (name) VALUES (?1)",
                params![category],
            )
            .map_err(|e| e.to_string())?;
    }
    for transaction in backup.transactions {
        db_transaction
            .execute(
                "INSERT INTO transactions (id, title, amount, category, date, type) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                params![
                    transaction.id,
                    transaction.title.trim(),
                    transaction.amount,
                    transaction.category.trim(),
                    transaction.date,
                    transaction.transaction_type
                ],
            )
            .map_err(|e| e.to_string())?;
    }
    db_transaction.commit().map_err(|e| e.to_string())
}

#[tauri::command]
fn add(
    state: State<DbState>,
    title: String,
    amount: f64,
    category: String,
    date: String,
    transaction_type: String,
) -> Result<i64, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db.execute(
        "INSERT INTO transactions (title, amount, category, date, type) VALUES (?1, ?2, ?3, ?4, ?5)",
        params![title, amount, category, date, transaction_type],
    )
    .map_err(|e| e.to_string())?;

    Ok(db.last_insert_rowid())
}

#[tauri::command]
fn update(
    state: State<DbState>,
    id: i64,
    title: String,
    amount: f64,
    category: String,
    date: String,
    transaction_type: String,
) -> Result<(), String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db.execute(
        "UPDATE transactions SET title = ?1, amount = ?2, category = ?3, date = ?4, type = ?5 WHERE id = ?6",
        params![title, amount, category, date, transaction_type, id],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
fn delete(state: State<DbState>, id: i64) -> Result<(), String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db.execute("DELETE FROM transactions WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
fn get_categories(state: State<DbState>) -> Result<Vec<String>, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    load_categories(&db)
}

#[tauri::command]
fn add_category(state: State<DbState>, name: String) -> Result<(), String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db.execute(
        "INSERT OR IGNORE INTO categories (name) VALUES (?1)",
        params![name],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn delete_category(state: State<DbState>, name: String) -> Result<(), String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db.execute("DELETE FROM categories WHERE name = ?1", params![name])
        .map_err(|e| e.to_string())?;
    Ok(())
}

fn init_db(app_handle: &AppHandle) -> Result<Connection, Box<dyn std::error::Error>> {
    let app_dir = app_handle
        .path()
        .app_data_dir()
        .expect("failed to get app data dir");
    std::fs::create_dir_all(&app_dir)?;
    let db_path = app_dir.join("mohar.db");

    let db = Connection::open(db_path)?;

    // Create transactions table (replacing expenses)
    db.execute(
        "CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            amount REAL NOT NULL,
            category TEXT NOT NULL,
            date TEXT NOT NULL,
            type TEXT NOT NULL
        )",
        [],
    )?;

    // Create categories table
    db.execute(
        "CREATE TABLE IF NOT EXISTS categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE
        )",
        [],
    )?;

    // Insert some default categories
    let default_categories = vec![
        "Food",
        "Transport",
        "Entertainment",
        "Salary",
        "Gift",
        "Other",
    ];
    for cat in default_categories {
        db.execute(
            "INSERT OR IGNORE INTO categories (name) VALUES (?1)",
            params![cat],
        )?;
    }

    Ok(db)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let db = init_db(app.handle())?;
            app.manage(DbState { db: Mutex::new(db) });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            list,
            add,
            update,
            delete,
            get_categories,
            add_category,
            delete_category,
            export_backup,
            export_csv,
            import_backup
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn test_db() -> Connection {
        let db = Connection::open_in_memory().unwrap();
        db.execute_batch(
            "CREATE TABLE transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                amount REAL NOT NULL,
                category TEXT NOT NULL,
                date TEXT NOT NULL,
                type TEXT NOT NULL
            );
            CREATE TABLE categories (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE
            );",
        )
        .unwrap();
        db
    }

    fn sample_transaction(id: i64, category: &str, transaction_type: &str) -> Transaction {
        Transaction {
            id,
            title: "Test entry".to_owned(),
            amount: 25.0,
            category: category.to_owned(),
            date: "2026-01-15".to_owned(),
            transaction_type: transaction_type.to_owned(),
        }
    }

    fn sample_backup(transaction: Transaction) -> BackupData {
        BackupData {
            format_version: 1,
            exported_at: "2026-01-15T00:00:00Z".to_owned(),
            transactions: vec![transaction],
            categories: vec!["Groceries".to_owned()],
        }
    }

    #[test]
    fn restore_replaces_transactions_and_includes_transaction_categories() {
        let mut db = test_db();
        db.execute("INSERT INTO categories (name) VALUES ('Old')", [])
            .unwrap();
        db.execute(
            "INSERT INTO transactions (title, amount, category, date, type) VALUES ('Old entry', 10, 'Old', '2026-01-01', 'expense')",
            [],
        )
        .unwrap();

        import_backup_data(
            &mut db,
            sample_backup(sample_transaction(8, "Unlisted", "income")),
        )
        .unwrap();

        let transactions = load_transactions(&db).unwrap();
        assert_eq!(transactions.len(), 1);
        assert_eq!(transactions[0].id, 8);
        assert_eq!(transactions[0].category, "Unlisted");
        assert_eq!(load_categories(&db).unwrap(), vec!["Groceries", "Unlisted"]);
    }

    #[test]
    fn invalid_restore_leaves_existing_data_untouched() {
        let mut db = test_db();
        db.execute(
            "INSERT INTO transactions (title, amount, category, date, type) VALUES ('Keep me', 10, 'Old', '2026-01-01', 'expense')",
            [],
        )
        .unwrap();

        let result = import_backup_data(
            &mut db,
            sample_backup(sample_transaction(2, "Other", "transfer")),
        );

        assert!(result.is_err());
        let transactions = load_transactions(&db).unwrap();
        assert_eq!(transactions.len(), 1);
        assert_eq!(transactions[0].title, "Keep me");
    }
}
