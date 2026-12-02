import { useEffect, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { listPhp, listSshHosts, probeLocal, probeSsh, runLocal, runSsh } from "./lib/api.js";
import { loadHistory, rememberHistory } from "./lib/history.js";
import { loadList, saveList } from "./lib/localStore.js";
import { missingSession } from "./lib/sshSessions.js";
import { runSource } from "./lib/runSource.js";
import { sshRequest } from "./lib/sshRequest.js";
import useSshSessions from "./useSshSessions.js";

const RECENT_KEY = "wident-recent";
const SNIPPET_KEY = "wident-snippets";

export default function useWorkspace() {
  const sessions = useSshSessions();
  const [path, setPath] = useState("");
  const [code, setCode] = useState("return 1 + 1;\n");
  const [phpList, setPhpList] = useState([]);
  const [hosts, setHosts] = useState([]);
  const [mode, setMode] = useState("local");
  const [probe, setProbe] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [panel, setPanel] = useState("");
  const [recent, setRecent] = useState(() => loadList(RECENT_KEY));
  const [history, setHistory] = useState(loadHistory);
  const [snippets, setSnippets] = useState(() => loadList(SNIPPET_KEY));
  const [snippetTitle, setSnippetTitle] = useState("");
  const [selection, setSelection] = useState("");

  useEffect(() => {
    if (!("__TAURI_INTERNALS__" in window)) {
      return;
    }
    listPhp().then(setPhpList).catch((err) => setError(messageOf(err)));
    listSshHosts().then(setHosts).catch((err) => setError(messageOf(err)));
  }, []);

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

  async function browse() {
    setError("");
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
    if (!nextPath.trim()) {
      return;
    }
    setError("");
    setBusy(true);
    try {
      setProbe(await probeLocal(nextPath));
      setMode("local");
      remember(nextPath);
    } catch (err) {
      setProbe(null);
      setError(messageOf(err));
    } finally {
      setBusy(false);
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
    const problem = missingSession(session);
    if (problem) {
      sessions.setNotice(problem);
      return;
    }
    setError("");
    setBusy(true);
    setMode("ssh");
    sessions.setActiveId(session.id);
    try {
      const report = await probeSsh(requestFor(session, ""));
      setResult(report);
      setProbe(report.project);
      const version = report.project?.laravel_version;
      sessions.setNotice(version ? `Connected. Laravel ${version}.` : "Connected.");
      if (closeOnSuccess) {
        setPanel("");
      }
    } catch (err) {
      sessions.setNotice(messageOf(err));
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function run() {
    const source = runSource(code, selection);
    setError("");
    if (mode === "ssh") {
      const session = sessions.active;
      if (!session || missingSession(session)) {
        setPanel("ssh");
        setError("Choose a saved SSH connection with a remote folder.");
        return;
      }
      await execute(runSsh(requestFor(session, source)), source);
      return;
    }
    if (!path.trim()) {
      setPanel("folder");
      setError("Choose a project directory first.");
      return;
    }
    await execute(runLocal(path, source), source);
  }

  async function execute(pending, source) {
    setBusy(true);
    try {
      const report = await pending;
      setResult(report);
      setHistory((current) => rememberHistory(current, source));
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  function recall(item) {
    setCode(item.code);
    setPanel("");
  }

  function saveSnippet() {
    const title = snippetTitle.trim() || code.trim().split("\n")[0].slice(0, 42) || "Snippet";
    setSnippets((current) => {
      const next = [{ id: String(Date.now()), title, code }, ...current].slice(0, 30);
      saveList(SNIPPET_KEY, next);
      return next;
    });
    setSnippetTitle("");
  }

  return {
    browse, busy, changeConnection: sessions.changeConnection, code, connectSession,
    createConnection: sessions.createConnection, createGroup: sessions.createGroup,
    deleteConnection: sessions.deleteConnection, error, history, hosts, inspectLocal, mode, panel,
    path, phpList, pickPath, pickSshConfig, probe, recent, result, run, saveSession, saveSnippet,
    selection, setSelection,
    selectSession: sessions.setSelectedId, selectedSession: sessions.selected,
    selectedSessionId: sessions.selectedId, setCode, setMode, setPath, setSnippetTitle,
    snippetTitle, snippets, sshNotice: sessions.notice, sshStore: sessions.store,
    recall,
    sudoStored: sessions.sudoStored, saveSudoPassword: sessions.saveSudoPassword,
    forgetSudoPassword: sessions.forgetSudoPassword, testSession,
    togglePanel,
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
