use serde_json::Value;

use crate::error::Result;

pub fn constraint_from_composer_json(text: &str) -> Result<Option<String>> {
    let value: Value = serde_json::from_str(text)?;
    Ok(value
        .get("require")
        .and_then(|require| require.get("laravel/framework"))
        .and_then(Value::as_str)
        .map(str::to_string))
}

pub fn package_name(text: &str) -> Result<Option<String>> {
    let value: Value = serde_json::from_str(text)?;
    Ok(value.get("name").and_then(Value::as_str).map(str::to_string))
}

pub fn version_from_composer_lock(text: &str) -> Result<Option<String>> {
    let value: Value = serde_json::from_str(text)?;
    for section in ["packages", "packages-dev"] {
        let Some(packages) = value.get(section).and_then(Value::as_array) else {
            continue;
        };
        for package in packages {
            if package.get("name").and_then(Value::as_str) != Some("laravel/framework") {
                continue;
            }
            let version = package
                .get("version")
                .and_then(Value::as_str)
                .map(normalize_version);
            return Ok(version);
        }
    }
    Ok(None)
}

pub fn normalize_version(version: &str) -> String {
    version.trim().trim_start_matches('v').to_string()
}

pub fn is_laravel_tree(has_artisan: bool, constraint: Option<&str>, has_framework_dir: bool) -> bool {
    has_artisan && (constraint.is_some() || has_framework_dir)
}

pub fn kind(has_artisan: bool, has_composer: bool, constraint: Option<&str>, has_framework_dir: bool) -> &'static str {
    if is_laravel_tree(has_artisan, constraint, has_framework_dir) {
        "laravel"
    } else if has_composer {
        "composer"
    } else {
        "plain"
    }
}

#[cfg(test)]
mod tests {
    use super::{constraint_from_composer_json, kind, normalize_version, version_from_composer_lock};

    #[test]
    fn reads_constraint_and_locked_version() {
        let composer = r#"{"require":{"php":"^8.3","laravel/framework":"^11.44"}}"#;
        let lock = r#"{"packages":[{"name":"symfony/console","version":"v7.0.0"},{"name":"laravel/framework","version":"v11.48.0"}]}"#;
        assert_eq!(
            constraint_from_composer_json(composer).unwrap().as_deref(),
            Some("^11.44")
        );
        assert_eq!(
            version_from_composer_lock(lock).unwrap().as_deref(),
            Some("11.48.0")
        );
        assert_eq!(normalize_version("v11.48.0"), "11.48.0");
    }

    #[test]
    fn classifies_projects() {
        assert_eq!(kind(true, true, Some("^11.44"), false), "laravel");
        assert_eq!(kind(false, true, None, false), "composer");
        assert_eq!(kind(false, false, None, false), "plain");
    }
}
