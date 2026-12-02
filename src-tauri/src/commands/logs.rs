use std::path::PathBuf;

use crate::commands::error::{fail, CommandError};
use wident_runner::RunResult;

#[tauri::command]
pub async fn logs_local(path: String, file: Option<String>) -> Result<RunResult, CommandError> {
    if path.trim().is_empty() {
        return Err(fail("Choose a project directory first."));
    }
    let target = file.unwrap_or_default();
    tauri::async_runtime::spawn_blocking(move || {
        wident_runner::logs_local(PathBuf::from(path).as_path(), &target).map_err(fail)
    })
    .await
    .map_err(fail)?
}
