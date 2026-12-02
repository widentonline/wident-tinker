use std::fs;
use std::path::{Path, PathBuf};

use serde::Serialize;

use crate::env_file;
use crate::error::{Error, Result};
use crate::laravel::{self, kind};
use crate::php_binary::{self, PhpBinary};

#[derive(Debug, Clone, Serialize)]
pub struct Inspect {
    pub path: PathBuf,
    pub kind: String,
    pub laravel_version: Option<String>,
    pub laravel_constraint: Option<String>,
    pub app_name: Option<String>,
    pub environment: Option<String>,
    pub php: PhpBinary,
}

pub fn inspect(path: impl AsRef<Path>) -> Result<Inspect> {
    let path = path.as_ref();
    if !path.is_dir() {
        return Err(Error::MissingDir(path.to_path_buf()));
    }
    let composer = read_optional(path.join("composer.json"))?;
    let lock = read_optional(path.join("composer.lock"))?;
    let env = read_optional(path.join(".env"))?;
    let constraint = composer
        .as_deref()
        .map(laravel::constraint_from_composer_json)
        .transpose()?
        .flatten();
    let has_framework = path.join("vendor/laravel/framework").is_dir();
    let has_artisan = path.join("artisan").is_file();
    let has_composer = composer.is_some();
    let locked = lock
        .as_deref()
        .map(laravel::version_from_composer_lock)
        .transpose()?
        .flatten();
    let project_kind = kind(
        has_artisan,
        has_composer,
        constraint.as_deref(),
        has_framework,
    );
    let version = if project_kind == "laravel" { locked } else { None };
    Ok(Inspect {
        app_name: app_name(env.as_deref(), composer.as_deref())?,
        environment: env.as_deref().and_then(|text| env_file::value(text, "APP_ENV")),
        laravel_constraint: if project_kind == "laravel" { constraint } else { None },
        laravel_version: version,
        kind: project_kind.to_string(),
        path: path.to_path_buf(),
        php: php_binary::php_for(path)?,
    })
}

fn app_name(env: Option<&str>, composer: Option<&str>) -> Result<Option<String>> {
    if let Some(name) = env.and_then(|text| env_file::value(text, "APP_NAME")) {
        if !name.is_empty() {
            return Ok(Some(name));
        }
    }
    composer.map(laravel::package_name).transpose().map(Option::flatten)
}

fn read_optional(path: PathBuf) -> Result<Option<String>> {
    if !path.is_file() {
        return Ok(None);
    }
    Ok(Some(fs::read_to_string(path)?))
}
