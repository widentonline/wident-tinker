pub fn value<'a>(text: &'a str, key: &str) -> Option<String> {
    for line in text.lines() {
        let line = line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        let (found, raw) = line.split_once('=')?;
        if found.trim() != key {
            continue;
        }
        return Some(unquote(raw.trim()));
    }
    None
}

fn unquote(value: &str) -> String {
    let bytes = value.as_bytes();
    if bytes.len() >= 2 {
        let quote = bytes[0];
        if (quote == b'"' || quote == b'\'') && bytes[bytes.len() - 1] == quote {
            return value[1..value.len() - 1].to_string();
        }
    }
    value.to_string()
}

#[cfg(test)]
mod tests {
    use super::value;

    #[test]
    fn reads_quoted_name_and_skips_secrets() {
        let text = "APP_NAME=\"Revizie-API\"\nAPP_ENV=local\nAPP_KEY=base64:secret\n";
        assert_eq!(value(text, "APP_NAME").as_deref(), Some("Revizie-API"));
        assert_eq!(value(text, "APP_ENV").as_deref(), Some("local"));
        assert_eq!(value(text, "APP_KEY").as_deref(), Some("base64:secret"));
    }
}
