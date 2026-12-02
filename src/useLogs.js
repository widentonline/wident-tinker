import { useEffect, useRef, useState } from "react";
import { logsLocal, logsSsh } from "./lib/api.js";
import { missingSession } from "./lib/sshSessions.js";
import { sshRequest } from "./lib/sshRequest.js";

export default function useLogs(workspace) {
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const fileRef = useRef("");
  const projectKey = `${workspace.mode}|${workspace.path}|${workspace.selectedSessionId || ""}`;
  const keyRef = useRef(projectKey);
  if (keyRef.current !== projectKey) {
    keyRef.current = projectKey;
    fileRef.current = "";
  }

  async function load(file) {
    if (!("__TAURI_INTERNALS__" in window)) {
      setError("Open logs from the app window.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const next = workspace.mode === "ssh" ? await logsSsh(remoteRequest(workspace, file)) : await logsLocal(workspace.path, file);
      fileRef.current = next?.logs?.selected || "";
      setReport(next);
    } catch (err) {
      setReport(null);
      setError(messageOf(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (workspace.panel !== "logs") {
      return undefined;
    }
    if (workspace.mode === "ssh") {
      const session = workspace.selectedSession;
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
    load(fileRef.current);
    return undefined;
  }, [workspace.panel, projectKey]);

  return { report, error, loading, load };
}

function remoteRequest(workspace, file) {
  const session = workspace.selectedSession;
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
