import { invoke } from "@tauri-apps/api/core";

async function openLink(url) {
  if (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window) {
    await invoke("open_link", { url });
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

function followLink(event) {
  event.preventDefault();
  const url = event.currentTarget.getAttribute("href");
  if (url) {
    openLink(url);
  }
}

export { openLink, followLink };
