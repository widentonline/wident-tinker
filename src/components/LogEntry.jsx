import { useState } from "react";
import CopyButton from "./CopyButton.jsx";
import { logEntryText, matchParts, traceLines, visibleMessage } from "../lib/logText.js";

export default function LogEntry({ entry, showFile, query }) {
  const [open, setOpen] = useState(false);
  const message = visibleMessage(entry);
  const trace = traceLines(entry).join("\n").trim();
  return (
    <article className={`log-entry ${entry.level}`}>
      <header>
        <span>{entry.level}</span>
        <time>{entry.time}</time>
        {showFile && entry.file ? <span className="log-file-name">{entry.file.split("/").pop()}</span> : null}
        <CopyButton text={logEntryText(entry)} label="Copy" />
      </header>
      <pre className="log-message"><Highlighted text={message} query={query} /></pre>
      {trace && open ? <pre className="log-trace">{trace}</pre> : null}
      {trace ? (
        <button type="button" onClick={() => setOpen((value) => !value)}>{open ? "Hide" : "Trace"}</button>
      ) : null}
    </article>
  );
}

function Highlighted({ text, query }) {
  return matchParts(text, query).map((part, index) => (
    part.hit ? <mark key={index}>{part.text}</mark> : part.text
  ));
}
