use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize)]
pub struct Payload {
    pub action: &'static str,
    pub cwd: String,
    pub code: String,
    pub target: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PhpSnapshot {
    pub version: String,
    pub binary: String,
    pub ini: Option<String>,
    pub sapi: String,
    pub xdebug: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProjectSnapshot {
    pub kind: String,
    pub path: String,
    pub laravel_version: Option<String>,
    pub laravel_constraint: Option<String>,
    pub app_name: Option<String>,
    pub environment: Option<String>,
    #[serde(default)]
    pub user: Option<String>,
    #[serde(default)]
    pub owner: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QueryRow {
    pub sql: String,
    pub time_ms: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ErrorLine {
    pub line: u32,
    pub text: String,
    pub hit: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ErrorFrame {
    #[serde(default)]
    pub file: Option<String>,
    #[serde(default)]
    pub line: Option<u32>,
    #[serde(default)]
    pub call: Option<String>,
    #[serde(default)]
    pub vendor: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ErrorCause {
    pub class: String,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RunError {
    pub message: String,
    pub class: String,
    pub file: Option<String>,
    pub line: Option<u32>,
    #[serde(default)]
    pub snippet: Vec<ErrorLine>,
    #[serde(default)]
    pub frames: Vec<ErrorFrame>,
    #[serde(default)]
    pub cause: Option<ErrorCause>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LogFile {
    pub name: String,
    pub path: String,
    pub bytes: u64,
    pub driver: String,
    pub channel: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LogIndex {
    pub channel: String,
    pub files: Vec<LogFile>,
    pub notes: Vec<String>,
    pub selected: String,
    pub truncated: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RunResult {
    pub ok: bool,
    pub output: String,
    pub format: String,
    pub duration_ms: u64,
    pub php: PhpSnapshot,
    pub project: ProjectSnapshot,
    pub queries: Vec<QueryRow>,
    pub error: Option<RunError>,
    pub notice: Option<String>,
    #[serde(default)]
    pub logs: Option<LogIndex>,
}
