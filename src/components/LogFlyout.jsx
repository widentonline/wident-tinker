import { useEffect, useRef, useState } from "react";
import LogEntry from "./LogEntry.jsx";
import LogFileMenu from "./LogFileMenu.jsx";
import LogFileTabs from "./LogFileTabs.jsx";
import LogSearch from "./LogSearch.jsx";
import { toggleSelection, splitSelection } from "../lib/logFiles.js";
import { entriesForFile, filterLogEntries, parseLog } from "../lib/logText.js";

export default function LogFlyout({ report, error, loading, onOpen }) {
  const scroll = useRef(null);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState("");
  const [activeFile, setActiveFile] = useState("");
  useEffect(() => {
    setPicked(report?.logs?.selected || "");
  }, [report?.logs?.selected]);
  useEffect(() => {
    const paths = splitSelection(picked);
    if (!paths.includes(activeFile)) {
      setActiveFile(paths[0] || "");
    }
  }, [picked, activeFile]);
  useEffect(() => {
    const node = scroll.current;
    if (!node) {
      return;
    }
    node.scrollTop = query.trim() === "" ? node.scrollHeight : 0;
  }, [report?.output, activeFile, query]);
  const logs = report?.logs;
  const files = logs?.files || [];
  const paths = splitSelection(picked);
  const chosen = files.filter((file) => paths.includes(file.path));
  const entries = filterLogEntries(entriesForFile(parseLog(report?.output || ""), activeFile, chosen.length < 2), query);

  function onToggle(path) {
    const next = toggleSelection(picked, path);
    if (!next) {
      return;
    }
    setPicked(next);
    onOpen(next);
  }

  return (
    <div className="log-pane">
      <header className="log-head">
        <h2>Logs</h2>
        <button type="button" onClick={() => onOpen(picked, true)} disabled={loading}>Refresh</button>
      </header>
      {logs ? <p className="log-channel">{logs.channel || "log"}{files.length ? ` · ${files.length} files` : ""}</p> : null}
      {error ? <p className="error">{error}</p> : null}
      {report?.error ? <p className="error">{report.error.class}: {report.error.message}</p> : null}
      {(logs?.notes || []).map((note) => <p key={note} className="log-note">{note}</p>)}
      <LogFileMenu files={files} selected={picked} disabled={loading} onToggle={onToggle} />
      <LogFileTabs files={chosen} active={activeFile} onPick={setActiveFile} />
      <LogSearch query={query} onQuery={setQuery} count={entries.length} />
      {logs?.truncated ? <p className="log-note">Showing the end of large files.</p> : null}
      <div className="log-scroll" ref={scroll}>
        {loading ? <p className="log-note">Reading logs…</p> : null}
        {!loading && logs && files.length === 0 ? <p className="log-note">No log files for this configuration.</p> : null}
        {!loading && query.trim() && entries.length === 0 ? <p className="log-note">No lines match.</p> : null}
        {!loading && !query.trim() && entries.length === 0 && picked ? <p className="log-note">This log is empty.</p> : null}
        {entries.map((entry, index) => (
          <LogEntry key={`${entry.file}-${entry.time}-${index}`} entry={entry} query={query} showFile={false} />
        ))}
      </div>
    </div>
  );
}
