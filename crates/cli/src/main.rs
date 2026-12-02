mod args;
mod print;

use std::path::PathBuf;
use std::process::ExitCode;

fn main() -> ExitCode {
    let mut argv = std::env::args().skip(1);
    let command = argv.next();
    let rest: Vec<String> = argv.collect();
    let result = match command.as_deref() {
        Some("php") => cmd_php(),
        Some("probe") => cmd_probe(&rest),
        Some("run") => cmd_run(&rest),
        Some("logs") => cmd_logs(&rest),
        Some("ssh-hosts") => cmd_hosts(),
        Some("ssh-probe") => cmd_ssh_probe(&rest),
        Some("ssh-run") => cmd_ssh_run(&rest),
        _ => {
            eprintln!(
                "usage:\n  wident php\n  wident probe <path>\n  wident run <path> --code <php>\n  wident ssh-hosts\n  wident ssh-probe <host> --path <dir> [--port N --user U --identity FILE]\n  wident ssh-run <host> --path <dir> --code <php>"
            );
            Err("unknown command".to_string())
        }
    };
    match result {
        Ok(()) => ExitCode::SUCCESS,
        Err(message) => {
            eprintln!("{message}");
            ExitCode::from(1)
        }
    }
}

fn cmd_php() -> Result<(), String> {
    let binaries = wident_core::discover().map_err(|err| err.to_string())?;
    for binary in binaries {
        println!(
            "{}  {}  {}  xdebug={}",
            binary.version,
            binary.source,
            binary.command.display(),
            binary.xdebug
        );
    }
    Ok(())
}

fn cmd_probe(args: &[String]) -> Result<(), String> {
    let path = args.first().ok_or("usage: wident probe <path>")?;
    let inspected = wident_core::inspect(PathBuf::from(path)).map_err(|err| err.to_string())?;
    print::inspect(&inspected);
    Ok(())
}

fn cmd_run(args: &[String]) -> Result<(), String> {
    let parsed = args::run_args(args)?;
    let result = wident_runner::execute_local(&parsed.path, &parsed.code).map_err(|err| err.to_string())?;
    print::result(&result);
    if result.ok { Ok(()) } else { Err("run failed".to_string()) }
}

fn cmd_logs(args: &[String]) -> Result<(), String> {
    let path = args.first().ok_or("usage: wident logs <path> [file]")?;
    let file = args.get(1).map(String::as_str).unwrap_or("");
    let result = wident_runner::logs_local(std::path::Path::new(path), file).map_err(|err| err.to_string())?;
    if let Some(logs) = &result.logs {
        println!("channel: {}", logs.channel);
        for file in &logs.files {
            println!("file: {} {} {}", file.channel, file.driver, file.path);
        }
        for note in &logs.notes {
            println!("note: {note}");
        }
        println!("selected: {}", logs.selected);
        println!("truncated: {}", logs.truncated);
    }
    if let Some(error) = &result.error {
        println!("error: {} {}", error.class, error.message);
        return Err("logs failed".to_string());
    }
    let preview: String = result.output.chars().take(500).collect();
    if !preview.is_empty() {
        println!("---");
        println!("{preview}");
    }
    Ok(())
}

fn cmd_hosts() -> Result<(), String> {
    for host in wident_remote::hosts_from_home().map_err(|err| err.to_string())? {
        println!("{}", host.alias);
    }
    Ok(())
}

fn cmd_ssh_probe(args: &[String]) -> Result<(), String> {
    let parsed = args::ssh_args(args)?;
    let result = wident_remote::probe(&parsed.endpoint, &parsed.path).map_err(|err| err.to_string())?;
    print::result(&result);
    Ok(())
}

fn cmd_ssh_run(args: &[String]) -> Result<(), String> {
    let parsed = args::ssh_args(args)?;
    let code = parsed.code.ok_or("--code is required")?;
    let result = wident_remote::run(&parsed.endpoint, &parsed.path, &code).map_err(|err| err.to_string())?;
    print::result(&result);
    if result.ok { Ok(()) } else { Err("remote run failed".to_string()) }
}
