use keyring::{Entry, Error as KeychainError};

const SERVICE: &str = "dev.wident.tinker.sudo";

pub fn store(account: &str, password: &str) -> Result<(), String> {
    let account = account_id(account)?;
    if password.is_empty() {
        return forget(account);
    }
    if password.contains('\n') || password.contains('\r') {
        return Err("sudo password must be a single line".to_string());
    }
    entry(account)?.set_password(password).map_err(|err| err.to_string())
}

pub fn load(account: &str) -> Result<Option<String>, String> {
    let account = account_id(account)?;
    match entry(account)?.get_password() {
        Ok(password) => Ok(Some(password)),
        Err(KeychainError::NoEntry) => Ok(None),
        Err(err) => Err(err.to_string()),
    }
}

pub fn stored(account: &str) -> Result<bool, String> {
    Ok(load(account)?.is_some())
}

pub fn forget(account: &str) -> Result<(), String> {
    let account = account_id(account)?;
    match entry(account)?.delete_credential() {
        Ok(()) => Ok(()),
        Err(KeychainError::NoEntry) => Ok(()),
        Err(err) => Err(err.to_string()),
    }
}

fn entry(account: &str) -> Result<Entry, String> {
    Entry::new(SERVICE, account).map_err(|err| err.to_string())
}

fn account_id(account: &str) -> Result<&str, String> {
    let account = account.trim();
    if account.is_empty()
        || account.len() > 128
        || account.chars().any(|char| char.is_control() || char == '/' || char == '\\')
    {
        return Err("invalid connection id".to_string());
    }
    Ok(account)
}
