use super::error::{fail, CommandError};

#[tauri::command]
pub fn open_link(url: String) -> Result<(), CommandError> {
    let url = url.trim();
    if !allowed(url) {
        return Err(fail("Only https and mailto links can be opened."));
    }
    std::process::Command::new("open")
        .arg(url)
        .spawn()
        .map(|_| ())
        .map_err(fail)
}

fn allowed(url: &str) -> bool {
    if let Some(rest) = url.strip_prefix("mailto:") {
        return email_ok(rest);
    }
    url.starts_with("https://")
        && url.len() <= 300
        && url.chars().all(|ch| ch.is_ascii() && !ch.is_whitespace() && ch != '"' && ch != '\'')
}

fn email_ok(rest: &str) -> bool {
    let address = rest.split('?').next().unwrap_or("");
    let mut parts = address.split('@');
    let local = parts.next().unwrap_or("");
    let host = parts.next().unwrap_or("");
    parts.next().is_none()
        && !local.is_empty()
        && host.contains('.')
        && address
            .chars()
            .all(|ch| ch.is_ascii_alphanumeric() || matches!(ch, '.' | '_' | '+' | '-' | '@'))
}

#[cfg(test)]
mod tests {
    use super::allowed;

    #[test]
    fn accepts_the_project_links() {
        assert!(allowed("mailto:office@webdirect.dev"));
        assert!(allowed("mailto:office@teninvent.ro"));
        assert!(allowed("https://github.com/widentonline/wident-tinker"));
        assert!(allowed("https://webdirect.dev"));
        assert!(!allowed("file:///etc/passwd"));
        assert!(!allowed("mailto:not-an-email"));
    }
}
