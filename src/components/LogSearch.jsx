export default function LogSearch({ query, onQuery, count }) {
  const active = query.trim() !== "";
  return (
    <div className="log-search-row">
      <input
        className="log-search"
        value={query}
        placeholder="Search logs"
        onChange={(event) => onQuery(event.target.value)}
      />
      {active ? <span className="log-note">{count === 1 ? "1 match" : `${count} matches`}</span> : null}
    </div>
  );
}
