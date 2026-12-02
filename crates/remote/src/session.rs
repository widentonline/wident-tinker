use std::fs;
use std::path::Path;

use crate::endpoint::Endpoint;
use crate::error::{Error, Result};
use crate::hosts::{self, SshHost};
use wident_runner::RunResult;

pub fn hosts_from_home() -> Result<Vec<SshHost>> {
    let Some(home) = dirs_home() else {
        return Ok(Vec::new());
    };
    let path = home.join(".ssh/config");
    if !path.is_file() {
        return Ok(Vec::new());
    }
    let text = fs::read_to_string(path)?;
    Ok(hosts::parse_config(&text))
}

pub fn probe(endpoint: &Endpoint, cwd: &Path) -> Result<RunResult> {
    let endpoint = prepare(endpoint, cwd)?;
    let prefix = endpoint.stdin_prefix();
    wident_runner::probe_prefixed(endpoint.php_command(), cwd, &prefix).map_err(Error::from)
}

pub fn logs(endpoint: &Endpoint, cwd: &Path, target: &str) -> Result<RunResult> {
    let endpoint = prepare(endpoint, cwd)?;
    let prefix = endpoint.stdin_prefix();
    wident_runner::logs_prefixed(endpoint.php_command(), cwd, target, &prefix).map_err(Error::from)
}

pub fn run(endpoint: &Endpoint, cwd: &Path, code: &str) -> Result<RunResult> {
    let endpoint = prepare(endpoint, cwd)?;
    let prefix = endpoint.stdin_prefix();
    wident_runner::run_prefixed(endpoint.php_command(), cwd, code, &prefix).map_err(Error::from)
}

fn prepare(endpoint: &Endpoint, cwd: &Path) -> Result<Endpoint> {
    let endpoint = endpoint.clone().for_project(&cwd.to_string_lossy());
    if let Some(password) = endpoint.sudo_password.as_deref() {
        if endpoint.run_as.is_some() && (password.contains('\n') || password.contains('\r')) {
            return Err(Error::SudoPassword);
        }
    }
    Ok(endpoint)
}

fn dirs_home() -> Option<std::path::PathBuf> {
    std::env::var_os("HOME").map(std::path::PathBuf::from)
}
