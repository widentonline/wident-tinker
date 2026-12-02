use std::path::PathBuf;
use std::process::Command;

#[derive(Clone)]
pub struct Endpoint {
    pub host: String,
    pub user: Option<String>,
    pub port: Option<u16>,
    pub identity: Option<PathBuf>,
    pub php: Option<String>,
    pub run_as: Option<String>,
    pub sudo_password: Option<String>,
}

impl std::fmt::Debug for Endpoint {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        formatter
            .debug_struct("Endpoint")
            .field("host", &self.host)
            .field("user", &self.user)
            .field("port", &self.port)
            .field("identity", &self.identity)
            .field("php", &self.php)
            .field("run_as", &self.run_as)
            .field("sudo_password", &self.sudo_password.as_ref().map(|_| "set"))
            .finish()
    }
}

impl Endpoint {
    pub fn destination(&self) -> String {
        match &self.user {
            Some(user) if !user.is_empty() => format!("{user}@{}", self.host),
            _ => self.host.clone(),
        }
    }

    pub fn php_command(&self) -> Command {
        let mut command = Command::new("ssh");
        command.arg("-o").arg("BatchMode=yes");
        command.arg("-o").arg("ConnectTimeout=10");
        command.arg("-o").arg("StrictHostKeyChecking=accept-new");
        if let Some(port) = self.port {
            command.arg("-p").arg(port.to_string());
        }
        if let Some(identity) = &self.identity {
            command.arg("-i").arg(identity);
            command.arg("-o").arg("IdentitiesOnly=yes");
        }
        command.arg(self.destination());
        command.args(self.remote_command());
        command
    }

    pub fn for_project(mut self, path: &str) -> Self {
        let Some(owner) = home_user(path).filter(|user| is_user_token(user)) else {
            return self;
        };
        let login = self.user.as_deref().unwrap_or("").trim();
        if !login.is_empty() && login != owner {
            self.run_as = Some(owner);
        }
        self
    }

    pub fn stdin_prefix(&self) -> String {
        match self.sudo_password.as_deref() {
            Some(password) if self.uses_sudo_password() => format!("{password}\n"),
            _ => String::new(),
        }
    }

    fn remote_command(&self) -> Vec<String> {
        let php = self.remote_php().to_string();
        match self.run_as.as_deref().filter(|user| is_user_token(user)) {
            Some(user) if self.uses_sudo_password() => vec![sudo_with_password(user, &php)],
            Some(user) => vec![
                String::from("sudo"),
                String::from("-n"),
                String::from("-u"),
                user.to_string(),
                String::from("--"),
                php,
            ],
            None => vec![php],
        }
    }

    fn uses_sudo_password(&self) -> bool {
        self.run_as.as_deref().is_some_and(is_user_token)
            && self.sudo_password.as_deref().is_some_and(|password| !password.is_empty())
    }

    fn remote_php(&self) -> &str {
        match self.php.as_deref() {
            Some(binary) if is_php_token(binary) => binary,
            _ => "php",
        }
    }
}

fn home_user(path: &str) -> Option<String> {
    let rest = path.trim().strip_prefix("/home/")?;
    let user = rest.split('/').next().unwrap_or("");
    if user.is_empty() { None } else { Some(user.to_string()) }
}

fn sudo_with_password(user: &str, php: &str) -> String {
    format!(
        "read -r wident_pw; {{ printf '%s\\n' \"$wident_pw\"; cat; }} | sudo -S -p '' -u '{user}' -- '{php}'"
    )
}

fn is_user_token(user: &str) -> bool {
    !user.is_empty()
        && user.chars().all(|char| char.is_ascii_alphanumeric() || char == '-' || char == '_')
}

#[cfg(test)]
mod tests {
    use super::Endpoint;

    fn sample(user: &str) -> Endpoint {
        Endpoint {
            host: "server".into(),
            user: Some(user.into()),
            port: None,
            identity: None,
            php: None,
            run_as: None,
            sudo_password: None,
        }
    }

    #[test]
    fn different_directory_user_runs_php() {
        let endpoint = sample("login");
        let ready = endpoint.for_project("/home/site-user/app");
        assert_eq!(ready.user.as_deref(), Some("login"));
        assert_eq!(ready.run_as.as_deref(), Some("site-user"));
        assert_eq!(ready.remote_command().join(" "), "sudo -n -u site-user -- php");
        assert_eq!(ready.stdin_prefix(), "");
    }

    #[test]
    fn sudo_password_goes_to_stdin_not_the_command() {
        let mut endpoint = sample("login");
        endpoint.sudo_password = Some("s3cret".into());
        let ready = endpoint.for_project("/home/site-user/app");
        let command = ready.remote_command().join(" ");
        assert!(command.contains("sudo -S"));
        assert!(!command.contains("s3cret"));
        assert_eq!(ready.stdin_prefix(), "s3cret\n");
    }

    #[test]
    fn same_directory_user_does_not_change_login() {
        let ready = sample("site-user").for_project("/home/site-user/app/");
        assert_eq!(ready.user.as_deref(), Some("site-user"));
        assert_eq!(ready.run_as, None);
    }
}

fn is_php_token(binary: &str) -> bool {
    !binary.is_empty()
        && binary.chars().all(|char| {
            char.is_ascii_alphanumeric() || matches!(char, '/' | '.' | '_' | '-' | '+' | '~')
        })
}
