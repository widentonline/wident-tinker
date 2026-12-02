use std::path::PathBuf;

use crate::commands::error::{fail, CommandError};
use wident_runner::RunResult;

#[tauri::command]
pub async fn run_local(path: String, code: String) -> Result<RunResult, CommandError> {
    tauri::async_runtime::spawn_blocking(move || {
        wident_runner::execute_local(PathBuf::from(path).as_path(), &code).map_err(fail)
    })
    .await
    .map_err(fail)?
}
