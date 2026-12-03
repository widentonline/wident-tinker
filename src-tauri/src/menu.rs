use tauri::menu::{Menu, MenuItem, MenuItemKind};
use tauri::{App, Emitter};

const ABOUT_ID: &str = "about";

pub fn install(app: &App) -> tauri::Result<()> {
    let handle = app.handle();
    let menu = Menu::default(handle)?;
    if let Some(MenuItemKind::Submenu(app_menu)) = menu.items()?.into_iter().next() {
        app_menu.remove_at(0)?;
        let about = MenuItem::with_id(handle, ABOUT_ID, "About Wident Tinker", true, None::<&str>)?;
        app_menu.insert(&about, 0)?;
    }
    app.set_menu(menu)?;
    app.on_menu_event(|app, event| {
        if event.id().as_ref() == ABOUT_ID {
            let _ = app.emit("about-open", ());
        }
    });
    Ok(())
}
