use std::path::PathBuf;

use wident_remote::Endpoint;

#[derive(Debug)]
pub struct RunArgs {
    pub path: PathBuf,
    pub code: String,
}

#[derive(Debug)]
pub struct SshArgs {
    pub endpoint: Endpoint,
    pub path: PathBuf,
    pub code: Option<String>,
}

pub fn flag<'a>(args: &'a [String], name: &str) -> Option<&'a str> {
    args.iter().position(|arg| arg == name).and_then(|index| args.get(index + 1)).map(String::as_str)
}

pub fn run_args(args: &[String]) -> Result<RunArgs, String> {
    let path = args.first().ok_or("usage: wident run <path> --code <php> | --file <file>")?;
    let code = if let Some(code) = flag(args, "--code") {
        code.to_string()
    } else if let Some(file) = flag(args, "--file") {
        std::fs::read_to_string(file).map_err(|err| err.to_string())?
    } else {
        return Err("pass --code or --file".to_string());
    };
    Ok(RunArgs {
        path: PathBuf::from(path),
        code,
    })
}

pub fn ssh_args(args: &[String]) -> Result<SshArgs, String> {
    let host = args.first().ok_or("usage: wident ssh-probe <host> --path <dir>")?.to_string();
    let path = flag(args, "--path").ok_or("--path is required")?;
    Ok(SshArgs {
        endpoint: Endpoint {
            host,
            user: flag(args, "--user").map(str::to_string),
            port: flag(args, "--port")
                .map(|value| value.parse::<u16>())
                .transpose()
                .map_err(|_| "--port is not a number")?,
            identity: flag(args, "--identity").map(PathBuf::from),
            php: flag(args, "--php").map(str::to_string),
            run_as: None,
            sudo_password: flag(args, "--sudo-password").map(str::to_string),
        },
        path: PathBuf::from(path),
        code: flag(args, "--code").map(str::to_string),
    })
}
