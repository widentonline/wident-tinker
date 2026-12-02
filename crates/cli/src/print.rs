use wident_core::Inspect;
use wident_runner::RunResult;

pub fn inspect(inspect: &Inspect) {
    println!("path: {}", inspect.path.display());
    println!("kind: {}", inspect.kind);
    println!(
        "php: {} ({}) {}",
        inspect.php.version,
        inspect.php.source,
        inspect.php.binary
    );
    if let Some(version) = &inspect.laravel_version {
        println!("laravel: {version}");
    }
    if let Some(constraint) = &inspect.laravel_constraint {
        println!("constraint: {constraint}");
    }
    if let Some(name) = &inspect.app_name {
        println!("app: {name}");
    }
    if let Some(environment) = &inspect.environment {
        println!("env: {environment}");
    }
}

pub fn result(result: &RunResult) {
    println!(
        "php: {} {}",
        result.php.version, result.php.binary
    );
    println!("kind: {}", result.project.kind);
    if let Some(version) = &result.project.laravel_version {
        println!("laravel: {version}");
    }
    if let Some(name) = &result.project.app_name {
        println!("app: {name}");
    }
    if let Some(environment) = &result.project.environment {
        println!("env: {environment}");
    }
    println!("ok: {}", result.ok);
    println!("duration_ms: {}", result.duration_ms);
    if let Some(error) = &result.error {
        println!("error: {} {}", error.class, error.message);
        if let Some(cause) = &error.cause {
            println!("caused by: {} {}", cause.class, cause.message);
        }
        if let (Some(file), Some(line)) = (&error.file, error.line) {
            println!("at: {file}:{line}");
        }
        for row in &error.snippet {
            let mark = if row.hit { ">" } else { " " };
            println!("{mark} {:>4} | {}", row.line, row.text);
        }
        for frame in &error.frames {
            if let Some(count) = frame.vendor {
                println!("  + {count} vendor frames");
                continue;
            }
            if let Some(file) = &frame.file {
                println!("  {file}:{}", frame.line.unwrap_or(0));
            }
            if let Some(call) = &frame.call {
                println!("    {call}");
            }
        }
    }
    if !result.output.is_empty() {
        println!("--- output ---");
        println!("{}", result.output);
    }
    for query in &result.queries {
        println!("sql: {} ({} ms)", query.sql, query.time_ms);
    }
}
