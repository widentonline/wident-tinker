import CopyButton from "./CopyButton.jsx";
import { formatSql } from "../lib/sqlFormat.js";

export default function QueryList({ queries }) {
  if (!queries || queries.length === 0) {
    return <p className="query-empty">No queries.</p>;
  }
  return (
    <ul className="queries">
      {queries.map((query, index) => (
        <QueryRow key={`${index}-${query.time_ms}`} query={query} />
      ))}
    </ul>
  );
}

function QueryRow({ query }) {
  const sql = formatSql(query.sql);
  return (
    <li>
      <div className="query-meta">
        <span>{query.time_ms} ms</span>
        <CopyButton text={sql} label="Copy" />
      </div>
      <pre className="query-sql">{sql}</pre>
    </li>
  );
}
