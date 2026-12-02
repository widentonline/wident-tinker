import { loadList, saveList } from "./localStore.js";

const HISTORY_KEY = "wident-history";
const LIMIT = 30;

function loadHistory() {
  return loadList(HISTORY_KEY).filter((item) => item && typeof item.code === "string" && item.code.trim());
}

function rememberHistory(current, code) {
  const source = String(code || "");
  if (!source.trim()) {
    return current;
  }
  const next = [{
    id: String(Date.now()),
    code: source,
    at: Date.now(),
  }, ...current.filter((item) => item.code !== source)].slice(0, LIMIT);
  saveList(HISTORY_KEY, next);
  return next;
}

function historyTime(at) {
  if (!at) {
    return "";
  }
  return new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export { historyTime, loadHistory, rememberHistory };
