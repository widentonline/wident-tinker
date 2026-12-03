import { loadHistory } from "./history.js";
import { loadJson, saveJson } from "./localStore.js";

const TABS_KEY = "wident-tabs";
let sequence = 0;

function nextId() {
  sequence += 1;
  return `${Date.now()}-${sequence}`;
}

function blankTab(partial = {}) {
  return {
    id: nextId(),
    title: "New tab",
    titleCustom: false,
    code: "return 1 + 1;\n",
    path: "",
    mode: "local",
    selection: "",
    probe: null,
    result: null,
    error: "",
    busy: false,
    history: [],
    outputTab: "output",
    logsOpen: false,
    connectionId: "",
    ...partial,
  };
}

function folderName(path) {
  const name = String(path || "").split("/").filter(Boolean).pop();
  return name || "New tab";
}

function connectionTitle(connection) {
  const label = connection?.label?.trim();
  if (label) {
    return label;
  }
  const host = connection?.host?.trim();
  return host || "New tab";
}

function sessionName(tab, connection) {
  if (tab.mode === "ssh" && connection) {
    return connectionTitle(connection);
  }
  if (String(tab.path || "").trim()) {
    return folderName(tab.path);
  }
  if (connection) {
    return connectionTitle(connection);
  }
  return "New tab";
}

function persistable(tab) {
  return {
    id: tab.id,
    title: tab.title || "New tab",
    titleCustom: Boolean(tab.titleCustom),
    code: typeof tab.code === "string" ? tab.code : "return 1 + 1;\n",
    path: tab.path || "",
    mode: tab.mode === "ssh" ? "ssh" : "local",
    history: Array.isArray(tab.history) ? tab.history.slice(0, 30) : [],
    outputTab: tab.outputTab === "sql" || tab.outputTab === "logs" ? tab.outputTab : "output",
    logsOpen: Boolean(tab.logsOpen),
    connectionId: tab.connectionId || "",
  };
}

function restoreTab(raw, tablet) {
  if (!raw || typeof raw !== "object" || typeof raw.id !== "string") {
    return null;
  }
  const saved = persistable(raw);
  return blankTab({
    ...saved,
    id: raw.id,
    mode: tablet ? "ssh" : saved.mode,
  });
}

function loadDesk(tablet) {
  const saved = loadJson(TABS_KEY, null);
  const restored = Array.isArray(saved?.tabs) ? saved.tabs.map((item) => restoreTab(item, tablet)).filter(Boolean) : [];
  if (restored.length > 0) {
    const activeId = restored.some((tab) => tab.id === saved.activeId) ? saved.activeId : restored[0].id;
    return { tabs: restored, activeId };
  }
  const first = blankTab({ mode: tablet ? "ssh" : "local", history: loadHistory() });
  return { tabs: [first], activeId: first.id };
}

function saveDesk(desk) {
  saveJson(TABS_KEY, {
    activeId: desk.activeId,
    tabs: desk.tabs.map(persistable),
  });
}

function patchDesk(desk, id, partial) {
  return {
    ...desk,
    tabs: desk.tabs.map((tab) => {
      if (tab.id !== id) {
        return tab;
      }
      const extra = typeof partial === "function" ? partial(tab) : partial;
      return { ...tab, ...extra };
    }),
  };
}

function addTab(desk, tablet) {
  const tab = blankTab({ mode: tablet ? "ssh" : "local" });
  return { tabs: [...desk.tabs, tab], activeId: tab.id };
}

function closeTab(desk, id, tablet) {
  const tabs = desk.tabs.filter((tab) => tab.id !== id);
  const remaining = tabs.length > 0 ? tabs : [blankTab({ mode: tablet ? "ssh" : "local" })];
  let activeId = desk.activeId;
  if (activeId === id) {
    const index = desk.tabs.findIndex((tab) => tab.id === id);
    const neighbor = desk.tabs[index - 1] || desk.tabs[index + 1];
    activeId = remaining.some((tab) => tab.id === neighbor?.id) ? neighbor.id : remaining[0].id;
  }
  if (!remaining.some((tab) => tab.id === activeId)) {
    activeId = remaining[0].id;
  }
  return { tabs: remaining, activeId };
}

export { addTab, blankTab, closeTab, connectionTitle, loadDesk, patchDesk, saveDesk, sessionName };
