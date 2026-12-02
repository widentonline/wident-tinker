use crate::commands::error::{fail, CommandError};
use wident_core::PhpBinary;

#[tauri::command]
pub fn list_php() -> Result<Vec<PhpBinary>, CommandError> {
    wident_core::discover().map_err(fail)
}
