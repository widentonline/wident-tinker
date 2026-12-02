use std::path::Path;
use std::process::Command;
use std::time::Duration;

use crate::error::{Error, Result};
use crate::process::{self, Captured};
use crate::protocol::{Payload, RunResult};
use crate::script;

const RUN_TIMEOUT: Duration = Duration::from_secs(60);

pub fn execute_local(cwd: &Path, code: &str) -> Result<RunResult> {
    let php = wident_core::php_for(cwd)?;
    let payload = payload("run", cwd, code);
    let script = script::render(&payload);
    let mut command = Command::new(&php.command);
    command.current_dir(cwd);
    interpret(process::run(command, &script, RUN_TIMEOUT)?, RUN_TIMEOUT)
}

pub fn probe_with(command: Command, cwd: &Path) -> Result<RunResult> {
    probe_prefixed(command, cwd, "")
}

pub fn probe_prefixed(command: Command, cwd: &Path, prefix: &str) -> Result<RunResult> {
    let timeout = Duration::from_secs(20);
    let payload = payload("probe", cwd, "");
    let script = script::render(&payload);
    interpret(process::run_prefixed(command, prefix, &script, timeout)?, timeout)
}

pub fn run_with(command: Command, cwd: &Path, code: &str) -> Result<RunResult> {
    run_prefixed(command, cwd, code, "")
}

pub fn run_prefixed(command: Command, cwd: &Path, code: &str, prefix: &str) -> Result<RunResult> {
    let payload = payload("run", cwd, code);
    let script = script::render(&payload);
    interpret(process::run_prefixed(command, prefix, &script, RUN_TIMEOUT)?, RUN_TIMEOUT)
}

pub fn logs_local(cwd: &Path, target: &str) -> Result<RunResult> {
    let php = wident_core::php_for(cwd)?;
    let mut command = Command::new(&php.command);
    command.current_dir(cwd);
    logs_prefixed(command, cwd, target, "")
}

pub fn logs_prefixed(command: Command, cwd: &Path, target: &str, prefix: &str) -> Result<RunResult> {
    let payload = Payload {
        action: "logs",
        cwd: cwd.display().to_string(),
        code: String::new(),
        target: target.to_string(),
    };
    let script = script::render(&payload);
    interpret(process::run_prefixed(command, prefix, &script, RUN_TIMEOUT)?, RUN_TIMEOUT)
}

fn payload(action: &'static str, cwd: &Path, code: &str) -> Payload {
    Payload {
        action,
        cwd: cwd.display().to_string(),
        code: code.to_string(),
        target: String::new(),
    }
}

pub fn interpret(captured: Captured, timeout: Duration) -> Result<RunResult> {
    if captured.timed_out {
        return Err(Error::Timeout(timeout.as_secs()));
    }
    let stdout = captured.stdout.trim();
    if stdout.is_empty() {
        let stderr = captured.stderr.trim();
        return Err(Error::Runner {
            message: if stderr.is_empty() {
                format!("php exited with {:?}", captured.status)
            } else {
                stderr.to_string()
            },
        });
    }
    match parse_result(stdout) {
        Ok(result) => Ok(result),
        Err(err) => Err(Error::Runner {
            message: explain(&captured, &err),
        }),
    }
}

fn parse_result(stdout: &str) -> std::result::Result<RunResult, serde_json::Error> {
    if let Ok(result) = serde_json::from_str::<RunResult>(stdout) {
        return Ok(result);
    }
    if let Some(start) = stdout.rfind('{') {
        if let Ok(result) = serde_json::from_str::<RunResult>(&stdout[start..]) {
            return Ok(result);
        }
    }
    serde_json::from_str(stdout)
}

fn explain(captured: &Captured, err: &serde_json::Error) -> String {
    if let Some(hint) = owner_hint(&captured.stderr) {
        return hint;
    }
    let preview: String = captured.stdout.trim().chars().take(180).collect();
    format!("{err}; stdout: {preview}; stderr: {}", captured.stderr.trim())
}

fn owner_hint(stderr: &str) -> Option<String> {
    if !stderr.contains("Permission denied") {
        return None;
    }
    let rest = stderr.split("/home/").nth(1)?;
    let user = rest.split(['/', ' ', ':', ')']).next().unwrap_or("");
    if user.is_empty() {
        return None;
    }
    Some(format!(
        "PHP cannot read this project as the SSH login. The folder belongs to {user}, so the command runs as {user}."
    ))
}

#[cfg(test)]
mod tests {
    use super::owner_hint;

    #[test]
    fn names_the_directory_user_when_env_is_unreadable() {
        let stderr = "PHP Warning: file(/home/site-user/app//.env): Failed to open stream: Permission denied";
        let hint = owner_hint(stderr).expect("hint");
        assert!(hint.contains("site-user"));
    }
}
