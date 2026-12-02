use crate::commands::error::{fail, CommandError};
use crate::secrets;

#[tauri::command]
pub fn store_sudo_password(id: String, password: String) -> Result<(), CommandError> {
    secrets::store(&id, &password).map_err(fail)
}

#[tauri::command]
pub fn sudo_password_stored(id: String) -> Result<bool, CommandError> {
    secrets::stored(&id).map_err(fail)
}

#[tauri::command]
pub fn forget_sudo_password(id: String) -> Result<(), CommandError> {
    secrets::forget(&id).map_err(fail)
}
