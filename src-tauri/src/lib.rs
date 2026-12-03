mod commands;
mod menu;
mod secrets;

use commands::logs::logs_local;
use commands::open::open_link;
use commands::php::list_php;
use commands::probe::probe_local;
use commands::run::run_local;
use commands::secrets::{forget_sudo_password, store_sudo_password, sudo_password_stored};
use commands::ssh::{list_ssh_hosts, logs_ssh, probe_ssh, run_ssh};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            menu::install(app)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            list_php,
            probe_local,
            run_local,
            list_ssh_hosts,
            logs_local,
            logs_ssh,
            open_link,
            probe_ssh,
            run_ssh,
            store_sudo_password,
            sudo_password_stored,
            forget_sudo_password
        ])
        .run(tauri::generate_context!())
        .expect("wident tinker failed to start");
}
