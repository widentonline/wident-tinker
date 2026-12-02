#[derive(Debug, serde::Serialize)]
pub struct CommandError {
    pub message: String,
}

pub fn fail(err: impl std::fmt::Display) -> CommandError {
    CommandError {
        message: err.to_string(),
    }
}
