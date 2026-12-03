import { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { open } from "@tauri-apps/plugin-dialog";
import { listPhp, listSshHosts, probeLocal, probeSsh, runLocal, runSsh } from "./lib/api.js";
import { rememberHistory } from "./lib/history.js";
import { indentCode as formatIndent } from "./lib/indentCode.js";
import { loadList, saveList } from "./lib/localStore.js";
import { findConnection, missingSession } from "./lib/sshSessions.js";
import { runSource } from "./lib/runSource.js";
import { isTabletShell } from "./lib/shell.js";
import { sshRequest } from "./lib/sshRequest.js";
import { sessionName } from "./lib/workTabs.js";
import useSshSessions from "./useSshSessions.js";
import useWorkTabs from "./useWorkTabs.js";

const RECENT_KEY = "wident-recent";
const SNIPPET_KEY = "wident-snippets";

export default function useWorkspace() {
  const tablet = isTabletShell();
  const sessions = useSshSessions();
  const work = useWorkTabs(tablet);
  const tab = work.active;
  const [phpList, setPhpList] = useState([]);
  const [hosts, setHosts] = useState([]);
  const [panel, setPanel] = useState("");
  const [recent, setRecent] = useState(() => loadList(RECENT_KEY));
  const [snippets, setSnippets] = useState(() => loadList(SNIPPET_KEY));
  const [snippetTitle, setSnippetTitle] = useState("");

  useEffect(() => {
    if (!("__TAURI_INTERNALS__" in window)) {
      return undefined;
    }
    const subscription = listen("about-open", () => setPanel("about"));
    return () => {
      subscription.then((stop) => stop());
    };
  }, []);

  useEffect(() => {
    if (!("__TAURI_INTERNALS__" in window)) {
      return;
    }
    if (!tablet) {
      listPhp().then(setPhpList).catch((err) => work.patch(tab.id, { error: messageOf(err) }));
    }
    listSshHosts().then(setHosts).catch((err) => work.patch(tab.id, { error: messageOf(err) }));
  }, [tablet]);

  useEffect(() => {
    sessions.setSelectedId(tab.connectionId || "");
    sessions.setActiveId(tab.connectionId || "");
  }, [tab.id]);

  useEffect(() => {
    const connection = findConnection(sessions.store, tab.connectionId);
    if (!connection || tab.titleCustom) {
      return;
    }
    const title = sessionName(tab, connection);
    if (title !== tab.title) {
      work.patch(tab.id, { title });
    }
  }, [sessions.store, tab.connectionId, tab.titleCustom, tab.mode]);

  function patch(partial) {
    work.patch(tab.id, partial);
  }

  function togglePanel(next) {
    setPanel((current) => (current === next ? "" : next));
  }

  function remember(nextPath) {
    setRecent((current) => {
      const next = [nextPath, ...current.filter((item) => item !== nextPath)].slice(0, 8);
      saveList(RECENT_KEY, next);
      return next;
    });
  }

  function setCode(code) {
    patch({ code });
  }

  function setPath(path) {
    patch((current) => ({
      path,
      title: current.titleCustom ? current.title : sessionName({ ...current, path }, bound(current)),
    }));
  }

  function setSelection(selection) {
    patch({ selection });
  }

  function chooseMode(next) {
    const mode = tablet ? "ssh" : next;
    patch((current) => ({
      mode,
      title: current.titleCustom ? current.title : sessionName({ ...current, mode }, bound(current)),
    }));
  }

  function setOutputTab(outputTab) {
    patch({ outputTab });
  }

  function setLogsOpen(logsOpen) {
    patch({ logsOpen });
  }

  function indentCode() {
    patch((current) => ({ code: formatIndent(current.code) }));
  }

  function renameTab(id, title) {
    work.patch(id, (current) => {
      const trimmed = title.trim();
      if (!trimmed) {
        return { title: sessionName(current, findConnection(sessions.store, current.connectionId)), titleCustom: false };
      }
      return { title: trimmed, titleCustom: true };
    });
  }

  async function browse() {
    patch({ error: "" });
    const selected = await open({ directory: true, multiple: false });
    if (typeof selected !== "string") {
      return;
    }
    setPath(selected);
    await inspectLocal(selected);
  }

  async function pickPath(nextPath) {
    setPath(nextPath);
    await inspectLocal(nextPath);
  }

  async function inspectLocal(nextPath) {
    const id = tab.id;
    if (tablet || !nextPath.trim()) {
      return;
    }
    work.patch(id, { error: "", busy: true });
    try {
      const report = await probeLocal(nextPath);
      work.patch(id, (current) => ({
        probe: report,
        mode: "local",
        busy: false,
        title: current.titleCustom ? current.title : sessionName({ ...current, path: nextPath, mode: "local" }, null),
      }));
      remember(nextPath);
    } catch (err) {
      work.patch(id, { probe: null, error: messageOf(err), busy: false });
    }
  }

  function pickSshConfig(alias) {
    sessions.pickConfig(hosts.find((item) => item.alias === alias));
  }

  function saveSession() {
    const problem = missingSession(sessions.selected);
    sessions.setNotice(problem || "Connection saved.");
  }

  async function testSession(session) {
    await openSession(session, false);
  }

  async function connectSession(session) {
    sessions.setSelectedId(session.id);
    await openSession(session, true);
  }

  async function openSession(session, closeOnSuccess) {
    const id = tab.id;
    const problem = missingSession(session);
    if (problem) {
      sessions.setNotice(problem);
      return;
    }
    work.patch(id, { error: "", busy: true, mode: "ssh", connectionId: session.id });
    sessions.setActiveId(session.id);
    try {
      const report = await probeSsh(requestFor(session, ""));
      work.patch(id, (current) => ({
        result: report,
        probe: report.project,
        busy: false,
        title: current.titleCustom ? current.title : sessionName({ ...current, mode: "ssh", connectionId: session.id }, session),
      }));
      const version = report.project?.laravel_version;
      sessions.setNotice(version ? `Connected. Laravel ${version}.` : "Connected.");
      if (closeOnSuccess) {
        setPanel("");
      }
    } catch (err) {
      sessions.setNotice(messageOf(err));
      work.patch(id, { error: messageOf(err), busy: false });
    }
  }

  async function run() {
    const id = tab.id;
    const source = runSource(tab.code, tab.selection);
    work.patch(id, { error: "" });
    if (tablet || tab.mode === "ssh") {
      const session = bound(tab);
      if (!session || missingSession(session)) {
        setPanel("ssh");
        work.patch(id, { error: "Choose a saved SSH connection with a remote folder." });
        return;
      }
      await execute(id, runSsh(requestFor(session, source)), source);
      return;
    }
    if (!tab.path.trim()) {
      setPanel("folder");
      work.patch(id, { error: "Choose a project directory first." });
      return;
    }
    await execute(id, runLocal(tab.path, source), source);
  }

  async function execute(id, pending, source) {
    work.patch(id, { busy: true });
    try {
      const report = await pending;
      work.patch(id, (current) => ({
        result: report,
        history: rememberHistory(current.history, source),
        busy: false,
      }));
    } catch (err) {
      work.patch(id, { error: messageOf(err), busy: false });
    }
  }

  function recall(item) {
    patch({ code: item.code });
    setPanel("");
  }

  function saveSnippet() {
    const title = snippetTitle.trim() || tab.code.trim().split("\n")[0].slice(0, 42) || "Snippet";
    setSnippets((current) => {
      const next = [{ id: String(Date.now()), title, code: tab.code }, ...current].slice(0, 30);
      saveList(SNIPPET_KEY, next);
      return next;
    });
    setSnippetTitle("");
  }

  function bound(current = tab) {
    return findConnection(sessions.store, current.connectionId);
  }

  return {
    browse, busy: tab.busy, changeConnection: sessions.changeConnection, code: tab.code, connectSession, tablet,
    createConnection: sessions.createConnection, createGroup: sessions.createGroup,
    deleteConnection: sessions.deleteConnection, error: tab.error, history: tab.history, hosts, inspectLocal, mode: tab.mode, panel,
    path: tab.path, phpList, pickPath, pickSshConfig, probe: tab.probe, recent, result: tab.result, run, saveSession, saveSnippet,
    selection: tab.selection, setSelection,
    selectSession: sessions.setSelectedId, selectedSession: sessions.selected,
    selectedSessionId: sessions.selectedId, setCode, setMode: chooseMode, setPath, setSnippetTitle,
    snippetTitle, snippets, sshNotice: sessions.notice, sshStore: sessions.store,
    recall,
    sudoStored: sessions.sudoStored, saveSudoPassword: sessions.saveSudoPassword,
    forgetSudoPassword: sessions.forgetSudoPassword, testSession,
    togglePanel,
    tabs: work.tabs, tabId: tab.id, openTab: work.open, closeTab: work.close, renameTab, focusTab: work.focus,
    outputTab: tab.outputTab || "output", logsOpen: Boolean(tab.logsOpen), setOutputTab, setLogsOpen,
    indentCode,
    boundSession: bound(),
  };
}

function requestFor(session, code) {
  return sshRequest({
    host: session.host.trim(),
    path: session.appFolder.trim(),
    code,
    user: session.username.trim(),
    port: session.port,
    identity: session.privateKey.trim(),
    php: session.phpBinary,
    secretId: session.id,
  });
}

function messageOf(err) {
  if (err && typeof err === "object" && typeof err.message === "string") {
    return err.message;
  }
  return String(err);
}
