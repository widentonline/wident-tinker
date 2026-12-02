use wident_core::Error as CoreError;

#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error(transparent)]
    Core(#[from] CoreError),
    #[error("{0}")]
    Spawn(String),
    #[error("{0}")]
    Io(String),
    #[error("php timed out after {0} seconds")]
    Timeout(u64),
    #[error("{message}")]
    Runner { message: String },
}

pub type Result<T> = std::result::Result<T, Error>;
