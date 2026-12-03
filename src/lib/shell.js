export function isTabletShell() {
  if (typeof window === "undefined") {
    return false;
  }
  const requested = new URLSearchParams(window.location.search).get("shell");
  if (requested === "tablet") {
    return true;
  }
  if (requested === "desktop") {
    return false;
  }
  return window.matchMedia("(pointer: coarse)").matches;
}
