# Wident Tinker

A desktop scratchpad for PHP and Laravel. Point it at a project, write a snippet, and run that snippet with the PHP already installed on the machine. A Laravel application is booted first, so facades, models, and that project's database are available. The same run can be sent over SSH to a remote directory.

<p align="center">
  <a href="https://webdirect.dev"><img src="docs/logos/webdirect.png" alt="WebDirect" height="72"></a>
  &nbsp;&nbsp;
  <a href="https://teninvent.ro"><img src="docs/logos/teninvent.png" alt="TEN INVENT" height="72"></a>
</p>

<p align="center">
  Created by <a href="https://webdirect.dev">WebDirect</a> and <a href="https://teninvent.ro">TEN INVENT</a>.<br>
  Contact <a href="mailto:office@webdirect.dev">office@webdirect.dev</a>
  · <a href="mailto:office@teninvent.ro">office@teninvent.ro</a>
</p>

The window is a Tauri 2 application. Rust finds PHP, boots the project, and opens SSH. A small PHP script is the execution engine. macOS is the first supported desktop.

## Features

- PHP editor with syntax coloring for a whole snippet, not only text wrapped in `<?php ?>`.
- Run the buffer, or only the current selection. The button label switches to **Run selection**.
- Laravel detection from the project files. The framework version comes from `vendor/composer/installed.php`, then `composer.lock`. After boot, the status bar shows the app name, environment, PHP version, and binary.
- Scalars print as text. Arrays, objects, and collections render as a collapsible dump, 20 items per depth. `dd()` is captured as well.
- **Output** and **SQL** tabs. Queries recorded by Laravel are listed with their time, bound values inlined, and each statement broken onto its clauses. Copy the result or the SQL from the header.
- Exceptions show the class, message, cause, file and line, a short source snippet, and the application frames. Vendor frames stay collapsed.
- History of what actually ran, stored locally. A click restores the full snippet.
- Named snippets stored locally.
- Logs read from `config/logging.php`: single files, daily files such as `laravel-YYYY-MM-DD.log`, and PHP's `error_log` when that channel is active and the file is readable. Entries show level, time, message, and a collapsible trace.
- SSH connection manager: groups, host, port, username, remote folder, private key, and PHP binary. Sessions are saved locally. Authentication is by key.

A phone or tablet has no local PHP, so that shell is remote-only. Any touch screen, or `?shell=tablet` in the window URL, hides the local folder and the local PHP runtime. Run, logs, and connect all use the saved SSH session. The Mac app stays unchanged and can still run code locally.

The SSH username is the one you type. When that login does not own the remote home directory, PHP runs as the directory owner through `sudo`. The sudo password is stored in the macOS Keychain under the service `dev.wident.tinker.sudo`. It is not written to local storage and it is not placed on the SSH command line.

## Requirements

- macOS
- [Rust](https://rustup.rs/) stable (edition 2021) and Cargo
- Node.js 22 and npm
- Xcode Command Line Tools (`xcode-select --install`), which Tauri needs to link the app
- A PHP CLI binary, used to execute snippets
- OpenSSH (`ssh`), used for remote projects

```sh
rustc --version
node --version
php --version
ssh -V
```

Set `WIDENT_PHP` to an absolute path when you want one binary and no discovery. Otherwise the app tries, in order, `php` on `PATH`, Lerd (`~/.local/share/lerd/bin`), Laravel Herd, and Homebrew (`/opt/homebrew/bin/php`, `/usr/local/bin/php`). The project directory is the working directory, so a `.php-version` shim is honored.

## Develop

From the repository root:

```sh
npm install
npm run tauri dev
```

This starts Vite at `http://localhost:1420` and opens the Wident Tinker window. A normal browser tab cannot call the Rust commands. Use the window.

Frontend edits reload through Vite. Changes under `src-tauri/`, `crates/`, and `runner-php/` need a rebuild. Stop the process with Ctrl+C and run `npm run tauri dev` again when a rebuild does not pick them up.

## Build

```sh
npm install
npm run tauri build
```

The release binary is `src-tauri/target/release/wident-tinker`. macOS bundles (`.app` and `.dmg`) are under `src-tauri/target/release/bundle/`.

## Command line

`wident` is the same engine without the window.

```sh
cargo build -p wident-cli --release
```

The binary is `target/release/wident`.

```sh
wident php
wident probe /path/to/project
wident run /path/to/project --code "return 1 + 1;"
wident run /path/to/project --file snippet.php
wident logs /path/to/project
wident logs /path/to/project storage/logs/laravel.log

wident ssh-hosts
wident ssh-probe example.com --path /home/user/app --user user --identity ~/.ssh/id_ed25519
wident ssh-run example.com --path /home/user/app --user user --identity ~/.ssh/id_ed25519 --code "return 1;"
```

`ssh-probe` and `ssh-run` also take `--port`, `--php`, and `--sudo-password`. Prefer the desktop app for the sudo password, because a command-line flag is visible to other processes. The app keeps it in the Keychain.

## Tests

```sh
cargo test --workspace
```

## Layout

| Path | Role |
| --- | --- |
| `src/` | React window: editor, output, SQL, history, snippets, logs, connections |
| `src-tauri/` | Tauri commands and the macOS bundle |
| `crates/core` | PHP discovery and Laravel detection |
| `crates/runner` | Local execution and log reading |
| `crates/remote` | SSH sessions |
| `crates/cli` | `wident` binary |
| `runner-php/` | PHP script concatenated into the runner at compile time |

Files in `runner-php/` have no `<?php` tag. They are included into one script. A change there shows up only after a Rust rebuild.

## License

MIT.
