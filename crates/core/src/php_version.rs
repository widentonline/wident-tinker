pub fn parse_cli_banner(banner: &str) -> Option<String> {
    let line = banner.lines().next()?.trim();
    let rest = line.strip_prefix("PHP ")?;
    let version = rest.split_whitespace().next()?;
    if version.is_empty() {
        return None;
    }
    Some(version.to_string())
}

#[cfg(test)]
mod tests {
    use super::parse_cli_banner;

    #[test]
    fn reads_first_line() {
        let banner = "PHP 8.4.27 (cli) (built: Oct 28 2026 08:54:08) (NTS)\nCopyright";
        assert_eq!(parse_cli_banner(banner).as_deref(), Some("8.4.27"));
    }

    #[test]
    fn rejects_other_tools() {
        assert_eq!(parse_cli_banner("Laravel Framework 11.48.0"), None);
    }
}
