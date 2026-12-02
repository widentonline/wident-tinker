use std::env;

#[test]
fn evaluates_plain_php() {
    let dir = env::temp_dir();
    let result = wident_runner::execute_local(&dir, "return 6 * 7;").expect("php runs");
    assert!(result.ok, "{:?}", result.error);
    assert!(result.output.contains("42"), "{}", result.output);
    assert!(result.php.version.starts_with("8."));
}

#[test]
fn boots_laravel_project_from_env() {
    let Ok(path) = env::var("WIDENT_LARAVEL") else {
        return;
    };
    let result = wident_runner::execute_local(path.as_ref(), "return app()->version();").expect("laravel boots");
    assert!(result.ok, "{:?}", result.error);
    assert_eq!(result.project.kind, "laravel");
    assert!(result.project.laravel_version.is_some());
    assert!(result.output.contains(result.project.laravel_version.as_deref().unwrap_or("missing")));
}
