#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error(transparent)]
    Runner(#[from] wident_runner::Error),
    #[error(transparent)]
    Io(#[from] std::io::Error),
    #[error("sudo password must be a single line")]
    SudoPassword,
}

pub type Result<T> = std::result::Result<T, Error>;
