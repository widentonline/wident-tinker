import { useEffect, useRef, useState } from "react";
import { logsLocal, logsSsh } from "./lib/api.js";
import { missingSession } from "./lib/sshSessions.js";
import { sshRequest } from "./lib/sshRequest.js";

export default function useLogs(workspace, active) {
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const fileRef = useRef("");
  const ticket = useRef(0);
  const timer = useRef(0);
  const projectKey = `${workspace.tabId}|${workspace.mode}|${workspace.path}|${workspace.boundSession?.id || ""}`;
  const keyRef = useRef(projectKey);
  if (keyRef.current !== projectKey) {
    keyRef.current = projectKey;
    fileRef.current = "";
  }

  function load(file, immediate = false) {
    fileRef.current = file;
    const current = ticket.current + 1;
    ticket.current = current;
    window.clearTimeout(timer.current);
    const run = () => fetchLogs(file, current);
    if (immediate) {
      run();
      return;
    }
    timer.current = window.setTimeout(run, 280);
  }

  async function fetchLogs(file, current) {
    if (!("__TAURI_INTERNALS__" in window)) {
      setError("Open logs from the app window.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const next = workspace.mode === "ssh" ? await logsSsh(remoteRequest(workspace, file)) : await logsLocal(workspace.path, file);
      if (current !== ticket.current) {
        return;
      }
      fileRef.current = next?.logs?.selected || "";
      setReport(next);
    } catch (err) {
      if (current !== ticket.current) {
        return;
      }
      setReport(null);
      setError(messageOf(err));
    } finally {
      if (current === ticket.current) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    if (!active) {
      return undefined;
    }
    if (workspace.mode === "ssh") {
      const session = workspace.boundSession;
      if (!session || missingSession(session)) {
        setReport(null);
        setError("Choose a saved SSH connection with a remote folder.");
        return undefined;
      }
    } else if (!workspace.path.trim()) {
      setReport(null);
      setError("Choose a project directory first.");
      return undefined;
    }
    load(fileRef.current, true);
    return () => window.clearTimeout(timer.current);
  }, [active, projectKey]);

  return { report, error, loading, load };
}

function remoteRequest(workspace, file) {
  const session = workspace.boundSession;
  if (!session) {
    throw new Error("Choose a saved SSH connection with a remote folder.");
  }
  return sshRequest({
    host: session.host.trim(),
    path: session.appFolder.trim(),
    code: "",
    user: session.username.trim(),
    port: session.port,
    identity: session.privateKey.trim(),
    php: session.phpBinary,
    secretId: session.id,
    file,
  });
}

function messageOf(err) {
  if (err && typeof err === "object" && typeof err.message === "string") {
    return err.message;
  }
  return String(err);
}
