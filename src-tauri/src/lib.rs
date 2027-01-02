use tauri::Manager;
use tauri_plugin_sql::{Migration, MigrationKind};

// Public so integration tests (tests/) can exercise the data layer.
pub mod commands;
pub mod db;
pub mod export;
pub mod format;
pub mod seed;

// Public so integration tests can (re)build a full schema identical to the
// production migration list before seeding.
pub fn initial_migrations() -> Vec<Migration> {
  vec![
    Migration {
      version: 1,
      description: "create_initial_tables",
      sql: include_str!("../migrations/001_initial.sql"),
      kind: MigrationKind::Up,
    },
    Migration {
      version: 2,
      description: "sale_sessions_variance",
      sql: "ALTER TABLE sale_sessions ADD COLUMN variance REAL;",
      kind: MigrationKind::Up,
    },
    Migration {
      version: 3,
      description: "sale_sessions_closed_by",
      sql: "ALTER TABLE sale_sessions ADD COLUMN closed_by INTEGER REFERENCES users(id);",
      kind: MigrationKind::Up,
    },
    Migration {
      version: 4,
      description: "sale_sessions_notes",
      sql: "ALTER TABLE sale_sessions ADD COLUMN notes TEXT;",
      kind: MigrationKind::Up,
    },
    // Applied releases must never drop entries from this list. v5 is kept for
    // machines where it already ran; it is a no-op because `backups` ships
    // with the initial schema (001_initial.sql) using file_path/status.
    Migration {
      version: 5,
      description: "backups_table",
      sql: "CREATE TABLE IF NOT EXISTS backups (\n  id         INTEGER PRIMARY KEY AUTOINCREMENT,\n  path       TEXT UNIQUE NOT NULL,\n  size_bytes INTEGER NOT NULL DEFAULT 0,\n  kind       TEXT NOT NULL DEFAULT 'manual',\n  created_at TEXT NOT NULL DEFAULT (datetime('now'))\n);",
      kind: MigrationKind::Up,
    },
    Migration {
      version: 6,
      description: "products_is_quick",
      sql: "ALTER TABLE products ADD COLUMN is_quick INTEGER NOT NULL DEFAULT 0;",
      kind: MigrationKind::Up,
    },
    Migration {
      version: 7,
      description: "sales_refunds",
      sql: "ALTER TABLE sale_items ADD COLUMN refunded_qty REAL NOT NULL DEFAULT 0;\nCREATE TABLE refunds (\n  id         INTEGER PRIMARY KEY AUTOINCREMENT,\n  refund_no  TEXT UNIQUE NOT NULL,\n  sale_id    INTEGER NOT NULL REFERENCES sales(id),\n  user_id    INTEGER REFERENCES users(id),\n  amount     REAL NOT NULL DEFAULT 0,\n  method     TEXT NOT NULL DEFAULT 'cash',\n  reason     TEXT,\n  created_at TEXT NOT NULL DEFAULT (datetime('now'))\n);\nCREATE TABLE refund_items (\n  id           INTEGER PRIMARY KEY AUTOINCREMENT,\n  refund_id    INTEGER NOT NULL REFERENCES refunds(id) ON DELETE CASCADE,\n  sale_item_id INTEGER NOT NULL REFERENCES sale_items(id),\n  product_id   INTEGER NOT NULL REFERENCES products(id),\n  qty          REAL NOT NULL,\n  amount       REAL NOT NULL\n);",
      kind: MigrationKind::Up,
    },
    // v8: track the password lifecycle so admins never set or know a user's
    // permanent password. `password_state` is one of:
    //   'set'     -> Active (user has a real password and can sign in normally)
    //   'pending' -> Pending Activation (created by admin, temp password only)
    //   'reset'   -> Password Reset Required (admin reset, must choose new one)
    // Combined with `is_active`, this gives Disabled (is_active = 0).
    Migration {
      version: 8,
      description: "users_password_state",
      sql: "ALTER TABLE users ADD COLUMN password_state TEXT NOT NULL DEFAULT 'set';",
      kind: MigrationKind::Up,
    },
    // v9: per-user permission overrides. When a user has rows here their
    // effective permissions are exactly this set; otherwise they inherit from
    // their role (see commands::auth::effective_permissions).
    Migration {
      version: 9,
      description: "user_permissions",
      sql: "CREATE TABLE IF NOT EXISTS user_permissions (\n  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,\n  permission_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,\n  PRIMARY KEY (user_id, permission_id)\n);",
      kind: MigrationKind::Up,
    }
  ]
}

pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .plugin(
      tauri_plugin_sql::Builder::default()
        .add_migrations("sqlite:store.db", initial_migrations())
        .build(),
    )
    .setup(|app| {
      // Single shared SQLite pool for every Rust command (see db::Db).
      app.manage(db::Db::default());
      // Authoritative signed-in identity for permission checks.
      app.manage(commands::guard::SessionState::default());
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      let handle = app.handle().clone();
      tauri::async_runtime::spawn(async move {
        // Corruption guard: check integrity *before* anything writes to the DB.
        // A corrupt file (e.g. "wrong # of entries in index", which makes every
        // cascading delete fail with SQLITE_CORRUPT/code 11) is reported and
        // seeding is skipped so we never mutate/re-seed a damaged database.
        match db::db_path(&handle) {
          Ok(path) => match db::integrity_check(&path).await {
            Ok(result) if result.trim() == "ok" => log::info!("DB integrity check: ok"),
            Ok(result) => {
              log::error!(
                "DB integrity check reported corruption: {result}. Seeding skipped; run repair_database to recover."
              );
              return;
            }
            Err(e) => log::error!("DB integrity check failed: {e}"),
          },
          Err(e) => log::error!("Cannot resolve DB path for integrity check: {e}"),
        }
        match seed::seed_app(&handle).await {
          Ok(()) => log::info!("Seed data ready"),
          Err(e) => log::error!("Seeding failed: {e}"),
        }
      });
      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      commands::auth::login,
      commands::auth::logout,
      commands::auth::verify_session,
      commands::auth::needs_setup,
      commands::auth::setup_admin,
      commands::auth::set_own_password,
      commands::auth::create_user,
      commands::auth::reset_user_password,
      commands::auth::delete_user,
      commands::auth::set_user_active,
      commands::auth::remove_user,
      commands::auth::update_user,
      commands::auth::update_user_permissions,
      commands::auth::list_roles,
      commands::auth::list_permissions,
      commands::auth::list_users,
      commands::auth::list_user_options,
      commands::catalog::list_categories,
      commands::catalog::create_category,
      commands::catalog::update_category,
      commands::catalog::delete_category,
      commands::catalog::create_product,
      commands::catalog::update_product,
      commands::catalog::delete_product,
      commands::catalog::set_product_active,
      commands::catalog::adjust_stock,
      commands::catalog::import_product_image,
      commands::catalog::import_products_csv,
      commands::catalog::import_products_xlsx,
      commands::catalog::export_products_xlsx,
      commands::catalog::list_stock_movements,
      commands::suppliers::list_suppliers,
      commands::suppliers::get_supplier,
      commands::suppliers::create_supplier,
      commands::suppliers::update_supplier,
      commands::suppliers::delete_supplier,
      commands::customers::record_customer_payment,
      commands::customers::list_customers,
      commands::customers::customer_stats,
      commands::customers::list_debtors,
      commands::customers::get_customer_history,
      commands::customers::customer_delete_check,
      commands::customers::create_customer,
      commands::customers::update_customer,
      commands::customers::delete_customer,
      commands::reports::sales_summary,
      commands::reports::revenue_trend,
      commands::reports::top_products,
      commands::reports::category_breakdown,
      commands::reports::sales_report,
      commands::reports::inventory_report,
      commands::reports::margin_report,
      commands::reports::export_sales_report,
      commands::reports::export_inventory,
      commands::reports::export_top_products,
      commands::reports::export_overview,
      commands::backup::create_backup,
      commands::backup::list_backups,
      commands::backup::delete_backup,
      commands::backup::check_db_integrity,
      commands::backup::restore_database,
      commands::backup::repair_database,
      commands::backup::export_full_workbook,
      commands::purchasing::create_supplier_invoice,
      commands::purchasing::list_supplier_invoices,
      commands::purchasing::get_supplier_invoice,
      commands::purchasing::add_supplier_payment,
      commands::purchasing::list_supplier_payments,
      commands::expenses::list_expense_categories,
      commands::expenses::create_expense_category,
      commands::expenses::delete_expense_category,
      commands::expenses::add_expense_out,
      commands::expenses::list_expenses,
      commands::expenses::expense_summary,
      commands::expenses::export_expenses,
      commands::sales::create_sale,
      commands::sales::void_sale,
      commands::sales::refund_sale,
      commands::sales::get_sale_for_refund,
      commands::sales::list_sales,
      commands::sales::get_sales_counts,
      commands::sales::hold_sale,
      commands::sales::resume_sale,
      commands::sales::cancel_held_sale,
      commands::sales::get_sale_receipt,
      commands::sessions::open_session,
      commands::sessions::close_session,
      commands::sessions::get_open_session,
      commands::sessions::list_sessions,
      commands::logs::list_audit_logs,
      commands::withdrawals::add_cash_withdrawal,
      commands::withdrawals::list_cash_withdrawals,
      commands::withdrawals::export_cash_withdrawals,
      commands::withdrawals::delete_cash_withdrawal,
      commands::settings::list_settings,
      commands::settings::set_setting,
      commands::settings::list_tax_profiles,
      commands::settings::save_tax_profile,
      commands::settings::set_default_tax_profile,
      commands::settings::delete_tax_profile,
      commands::settings::list_currencies,
      commands::settings::save_currency,
      commands::settings::set_base_currency,
      commands::settings::delete_currency,
      commands::settings::list_customers_lite,
      commands::queries::list_products,
      commands::queries::get_base_currency,
      commands::queries::last_backup_time,
      commands::queries::dashboard_kpis
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
