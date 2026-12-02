use std::path::PathBuf;

#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error("php binary not found")]
    PhpNotFound,
    #[error("php at {path} failed: {message}")]
    Php { path: PathBuf, message: String },
    #[error("directory not found: {0}")]
    MissingDir(PathBuf),
    #[error("{0}")]
    Message(String),
    #[error(transparent)]
    Io(#[from] std::io::Error),
    #[error(transparent)]
    Json(#[from] serde_json::Error),
}

pub type Result<T> = std::result::Result<T, Error>;
