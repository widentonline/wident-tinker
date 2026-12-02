import { useState } from "react";

export default function LogEntry({ entry }) {
  const [open, setOpen] = useState(false);
  const trace = entry.lines.join("\n").trim();
  return (
    <article className={`log-entry ${entry.level}`}>
      <header>
        <span>{entry.level}</span>
        <time>{entry.time}</time>
      </header>
      <pre className="log-message">{entry.message}</pre>
      {trace && open ? <pre className="log-trace">{trace}</pre> : null}
      {trace ? (
        <button type="button" onClick={() => setOpen((value) => !value)}>{open ? "Hide" : "Trace"}</button>
      ) : null}
    </article>
  );
}
