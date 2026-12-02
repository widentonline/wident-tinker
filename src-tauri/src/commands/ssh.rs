use std::path::PathBuf;

use crate::commands::error::{fail, CommandError};
use wident_remote::{hosts_from_home, Endpoint, SshHost};
use wident_runner::RunResult;

#[derive(Debug, serde::Deserialize)]
pub struct SshRequest {
    pub host: String,
    pub path: String,
    pub code: Option<String>,
    pub user: Option<String>,
    pub port: Option<u16>,
    pub identity: Option<String>,
    pub php: Option<String>,
    #[serde(default)]
    pub secret_id: Option<String>,
    #[serde(default)]
    pub file: Option<String>,
}

#[tauri::command]
pub fn list_ssh_hosts() -> Result<Vec<SshHost>, CommandError> {
    hosts_from_home().map_err(fail)
}

#[tauri::command]
pub async fn probe_ssh(request: SshRequest) -> Result<RunResult, CommandError> {
    let endpoint = endpoint(&request)?;
    let path = PathBuf::from(&request.path);
    tauri::async_runtime::spawn_blocking(move || wident_remote::probe(&endpoint, path.as_path()).map_err(fail))
        .await
        .map_err(fail)?
}

#[tauri::command]
pub async fn run_ssh(request: SshRequest) -> Result<RunResult, CommandError> {
    let code = request
        .code
        .clone()
        .filter(|code| !code.trim().is_empty())
        .ok_or_else(|| fail("code is empty"))?;
    let endpoint = endpoint(&request)?;
    let path = PathBuf::from(&request.path);
    tauri::async_runtime::spawn_blocking(move || wident_remote::run(&endpoint, path.as_path(), &code).map_err(fail))
        .await
        .map_err(fail)?
}

#[tauri::command]
pub async fn logs_ssh(request: SshRequest) -> Result<RunResult, CommandError> {
    let target = request.file.clone().unwrap_or_default();
    let endpoint = endpoint(&request)?;
    let path = PathBuf::from(&request.path);
    tauri::async_runtime::spawn_blocking(move || wident_remote::logs(&endpoint, path.as_path(), &target).map_err(fail))
        .await
        .map_err(fail)?
}

fn endpoint(request: &SshRequest) -> Result<Endpoint, CommandError> {
    Ok(Endpoint {
        host: request.host.clone(),
        user: request.user.clone(),
        port: request.port,
        identity: request.identity.as_ref().map(PathBuf::from),
        php: request.php.clone(),
        run_as: None,
        sudo_password: sudo_password(request.secret_id.as_deref())?,
    })
}

fn sudo_password(id: Option<&str>) -> Result<Option<String>, CommandError> {
    let Some(id) = id.filter(|id| !id.trim().is_empty()) else {
        return Ok(None);
    };
    crate::secrets::load(id).map_err(fail)
}
