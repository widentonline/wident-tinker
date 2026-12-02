import { useEffect, useRef } from "react";
import LogEntry from "./LogEntry.jsx";
import { parseLog } from "../lib/logText.js";

export default function LogFlyout({ report, error, loading, onOpen }) {
  const scroll = useRef(null);
  const logs = report?.logs;
  const entries = parseLog(report?.output || "");
  useEffect(() => {
    const node = scroll.current;
    if (node) {
      node.scrollTop = node.scrollHeight;
    }
  }, [report?.output, logs?.selected]);

  return (
    <div className="flyout logs-flyout">
      <header className="log-head">
        <h2>Logs</h2>
        <button type="button" onClick={() => onOpen(logs?.selected || "")} disabled={loading}>Refresh</button>
      </header>
      {logs ? <p className="log-channel">{logs.channel || "log"}{logs.files?.length ? ` · ${logs.files.length} files` : ""}</p> : null}
      {error ? <p className="error">{error}</p> : null}
      {report?.error ? <p className="error">{report.error.class}: {report.error.message}</p> : null}
      {(logs?.notes || []).map((note) => <p key={note} className="log-note">{note}</p>)}
      <div className="log-files">
        {(logs?.files || []).map((file) => (
          <button
            key={file.path}
            type="button"
            className={file.path === logs.selected ? "active" : ""}
            title={`${file.channel} · ${file.driver}`}
            onClick={() => onOpen(file.path)}
          >
            {file.name}
          </button>
        ))}
      </div>
      {logs?.truncated ? <p className="log-note">Showing the end of the file.</p> : null}
      <div className="log-scroll" ref={scroll}>
        {loading ? <p className="log-note">Reading logs…</p> : null}
        {!loading && logs && logs.files.length === 0 ? <p className="log-note">No log files for this configuration.</p> : null}
        {!loading && entries.length === 0 && logs?.selected ? <p className="log-note">This log is empty.</p> : null}
        {entries.map((entry, index) => <LogEntry key={`${entry.time}-${index}`} entry={entry} />)}
      </div>
    </div>
  );
}
