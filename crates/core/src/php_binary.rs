use std::path::{Path, PathBuf};
use std::process::Command;

use serde::Serialize;

use crate::error::{Error, Result};

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct PhpBinary {
    pub command: PathBuf,
    pub binary: String,
    pub version: String,
    pub ini: Option<String>,
    pub sapi: String,
    pub xdebug: bool,
    pub source: String,
}

#[derive(Debug, serde::Deserialize)]
struct PhpReport {
    version: String,
    binary: String,
    ini: Option<String>,
    sapi: String,
    xdebug: bool,
}

const REPORT: &str = r#"echo json_encode(["version"=>PHP_VERSION,"binary"=>PHP_BINARY,"ini"=>php_ini_loaded_file()?:null,"sapi"=>PHP_SAPI,"xdebug"=>extension_loaded("xdebug")]);"#;

pub fn discover() -> Result<Vec<PhpBinary>> {
    let mut found = Vec::new();
    for command in candidates()? {
        if let Ok(binary) = describe(&command) {
            if found.iter().any(|item: &PhpBinary| item.binary == binary.binary) {
                continue;
            }
            found.push(binary);
        }
    }
    if found.is_empty() {
        return Err(Error::PhpNotFound);
    }
    Ok(found)
}

pub fn default_php() -> Result<PhpBinary> {
    if let Some(explicit) = std::env::var_os("WIDENT_PHP") {
        return describe(Path::new(&explicit));
    }
    let all = discover()?;
    if let Some(on_path) = which("php") {
        if let Some(matched) = all.into_iter().find(|item| item.command == on_path) {
            return Ok(matched);
        }
    }
    discover()?.into_iter().next().ok_or(Error::PhpNotFound)
}

pub fn php_for(project: &Path) -> Result<PhpBinary> {
    if let Some(explicit) = std::env::var_os("WIDENT_PHP") {
        return describe_in(Path::new(&explicit), Some(project));
    }
    let command = which("php").unwrap_or_else(|| {
        candidates()
            .ok()
            .and_then(|paths| paths.into_iter().next())
            .unwrap_or_else(|| PathBuf::from("php"))
    });
    describe_in(&command, Some(project))
}

pub fn describe(command: &Path) -> Result<PhpBinary> {
    describe_in(command, None)
}

pub fn describe_in(command: &Path, cwd: Option<&Path>) -> Result<PhpBinary> {
    let mut process = Command::new(command);
    if let Some(cwd) = cwd {
        process.current_dir(cwd);
    }
    let output = process
        .arg("-r")
        .arg(REPORT)
        .output()
        .map_err(|err| Error::Php {
            path: command.to_path_buf(),
            message: err.to_string(),
        })?;
    if !output.status.success() {
        return Err(Error::Php {
            path: command.to_path_buf(),
            message: String::from_utf8_lossy(&output.stderr).trim().to_string(),
        });
    }
    let report: PhpReport = serde_json::from_slice(&output.stdout).map_err(|_| Error::Php {
        path: command.to_path_buf(),
        message: format!(
            "unexpected version report: {}",
            String::from_utf8_lossy(&output.stdout)
        ),
    })?;
    Ok(PhpBinary {
        source: source_of(command),
        command: command.to_path_buf(),
        binary: report.binary,
        version: report.version,
        ini: report.ini.filter(|ini| !ini.is_empty()),
        sapi: report.sapi,
        xdebug: report.xdebug,
    })
}

fn candidates() -> Result<Vec<PathBuf>> {
    let mut paths = Vec::new();
    if let Some(home) = dirs::home_dir() {
        push_lerd(&home, &mut paths);
        let herd = home.join("Library/Application Support/Herd/bin/php");
        push_file(&herd, &mut paths);
    }
    if let Some(path) = which("php") {
        push_file(&path, &mut paths);
    }
    for brew in ["/opt/homebrew/bin/php", "/usr/local/bin/php"] {
        push_file(Path::new(brew), &mut paths);
    }
    Ok(paths)
}

fn push_lerd(home: &Path, paths: &mut Vec<PathBuf>) {
    let bin = home.join(".local/share/lerd/bin");
    let Ok(entries) = std::fs::read_dir(&bin) else {
        return;
    };
    let mut names: Vec<PathBuf> = entries.filter_map(|entry| entry.ok().map(|item| item.path())).collect();
    names.sort();
    for path in names {
        let Some(name) = path.file_name().and_then(|name| name.to_str()) else {
            continue;
        };
        if is_php_command(name) {
            push_file(&path, paths);
        }
    }
}

fn push_file(path: &Path, paths: &mut Vec<PathBuf>) {
    if path.is_file() && !paths.iter().any(|existing| existing == path) {
        paths.push(path.to_path_buf());
    }
}

fn which(name: &str) -> Option<PathBuf> {
    let path = std::env::var_os("PATH")?;
    std::env::split_paths(&path).find_map(|dir| {
        let candidate = dir.join(name);
        candidate.is_file().then_some(candidate)
    })
}

fn is_php_command(name: &str) -> bool {
    if name == "php" {
        return true;
    }
    name.starts_with("php-native-")
        && !name.contains("fpm")
        && !name.ends_with(".version")
        && !name.ends_with(".published")
}

fn source_of(path: &Path) -> String {
    let text = path.to_string_lossy();
    if text.contains("lerd") {
        "lerd".to_string()
    } else if text.contains("Herd") {
        "herd".to_string()
    } else if text.contains("homebrew") || text.contains("Cellar") {
        "homebrew".to_string()
    } else {
        "path".to_string()
    }
}
