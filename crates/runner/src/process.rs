use std::io::{Read, Write};
use std::process::{Command, Stdio};
use std::thread;
use std::time::Duration;

use wait_timeout::ChildExt;

use crate::error::{Error, Result};

pub struct Captured {
    pub status: Option<i32>,
    pub stdout: String,
    pub stderr: String,
    pub timed_out: bool,
}

pub fn run(command: Command, script: &str, timeout: Duration) -> Result<Captured> {
    run_prefixed(command, "", script, timeout)
}

pub fn run_prefixed(mut command: Command, prefix: &str, script: &str, timeout: Duration) -> Result<Captured> {
    command.stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped());
    let mut child = command.spawn().map_err(|err| Error::Spawn(err.to_string()))?;
    if let Some(mut stdin) = child.stdin.take() {
        stdin.write_all(prefix.as_bytes()).map_err(|err| Error::Io(err.to_string()))?;
        stdin.write_all(script.as_bytes()).map_err(|err| Error::Io(err.to_string()))?;
    }
    let stdout = child.stdout.take();
    let stderr = child.stderr.take();
    let stdout_thread = thread::spawn(move || read_pipe(stdout));
    let stderr_thread = thread::spawn(move || read_pipe(stderr));
    let finished = child.wait_timeout(timeout).map_err(|err| Error::Io(err.to_string()))?;
    let timed_out = finished.is_none();
    if timed_out {
        let _ = child.kill();
        let _ = child.wait();
    }
    Ok(Captured {
        status: finished.and_then(|status| status.code()),
        stdout: join_pipe(stdout_thread),
        stderr: join_pipe(stderr_thread),
        timed_out,
    })
}

fn read_pipe(pipe: Option<impl Read>) -> String {
    let mut pipe = match pipe {
        Some(pipe) => pipe,
        None => return String::new(),
    };
    let mut buffer = Vec::new();
    let _ = pipe.read_to_end(&mut buffer);
    const LIMIT: usize = 2_000_000;
    if buffer.len() > LIMIT {
        buffer.truncate(LIMIT);
    }
    String::from_utf8_lossy(&buffer).into_owned()
}

fn join_pipe(handle: thread::JoinHandle<String>) -> String {
    handle.join().unwrap_or_default()
}
