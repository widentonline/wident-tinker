use serde::Serialize;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct SshHost {
    pub alias: String,
    pub hostname: String,
    pub user: Option<String>,
    pub port: Option<u16>,
    pub identity: Option<String>,
}

struct Block {
    aliases: Vec<String>,
    hostname: Option<String>,
    user: Option<String>,
    port: Option<u16>,
    identity: Option<String>,
}

pub fn parse_config(text: &str) -> Vec<SshHost> {
    let blocks = blocks_from(text);
    let defaults = blocks.iter().find(|block| block.aliases.iter().any(|alias| alias == "*"));
    let mut hosts = Vec::new();
    for block in &blocks {
        for alias in &block.aliases {
            if alias == "*" || alias.contains('*') || alias.contains('?') {
                continue;
            }
            if hosts.iter().any(|host: &SshHost| host.alias == *alias) {
                continue;
            }
            hosts.push(SshHost {
                hostname: block.hostname.clone().unwrap_or_else(|| alias.clone()),
                user: block.user.clone().or_else(|| defaults.and_then(|item| item.user.clone())),
                port: block.port.or_else(|| defaults.and_then(|item| item.port)),
                identity: block
                    .identity
                    .clone()
                    .or_else(|| defaults.and_then(|item| item.identity.clone())),
                alias: alias.clone(),
            });
        }
    }
    hosts
}

fn blocks_from(text: &str) -> Vec<Block> {
    let mut blocks = Vec::new();
    let mut current: Option<Block> = None;
    for line in text.lines() {
        let line = strip_comment(line).trim();
        if line.is_empty() {
            continue;
        }
        let mut parts = line.split_whitespace();
        let key = parts.next().unwrap_or("").to_ascii_lowercase();
        let value = parts.next().unwrap_or("").trim_matches('"').to_string();
        match key.as_str() {
            "host" => {
                if let Some(block) = current.take() {
                    blocks.push(block);
                }
                current = Some(Block {
                    aliases: line.split_whitespace().skip(1).map(str::to_string).collect(),
                    hostname: None,
                    user: None,
                    port: None,
                    identity: None,
                });
            }
            "hostname" => set_text(&mut current, |block| block.hostname = Some(value)),
            "user" => set_text(&mut current, |block| block.user = Some(value)),
            "port" => {
                if let (Some(block), Ok(port)) = (current.as_mut(), value.parse::<u16>()) {
                    block.port = Some(port);
                }
            }
            "identityfile" => {
                if let Some(block) = current.as_mut() {
                    if block.identity.is_none() {
                        block.identity = Some(value);
                    }
                }
            }
            _ => {}
        }
    }
    if let Some(block) = current {
        blocks.push(block);
    }
    blocks
}

fn set_text(current: &mut Option<Block>, write: impl FnOnce(&mut Block)) {
    if let Some(block) = current.as_mut() {
        write(block);
    }
}

fn strip_comment(line: &str) -> &str {
    match line.find('#') {
        Some(index) => &line[..index],
        None => line,
    }
}

#[cfg(test)]
mod tests {
    use super::parse_config;

    #[test]
    fn skips_wildcard_and_keeps_aliases() {
        let text = "Host *\n  User deploy\n  IdentityFile ~/.ssh/id_ed25519\nHost app db\n  HostName 203.0.113.10\n  Port 2222\nHost studio\n";
        let hosts = parse_config(text);
        let aliases: Vec<&str> = hosts.iter().map(|host| host.alias.as_str()).collect();
        assert_eq!(aliases, ["app", "db", "studio"]);
        assert_eq!(hosts[0].hostname, "203.0.113.10");
        assert_eq!(hosts[0].port, Some(2222));
        assert_eq!(hosts[0].user.as_deref(), Some("deploy"));
        assert_eq!(hosts[0].identity.as_deref(), Some("~/.ssh/id_ed25519"));
        assert_eq!(hosts[2].hostname, "studio");
    }
}
