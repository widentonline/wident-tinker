use std::path::PathBuf;

use crate::commands::error::{fail, CommandError};
use wident_core::Inspect;

#[tauri::command]
pub fn probe_local(path: String) -> Result<Inspect, CommandError> {
    wident_core::inspect(PathBuf::from(path)).map_err(fail)
}
