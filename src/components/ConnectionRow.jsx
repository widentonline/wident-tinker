export default function ConnectionRow({ connection, selected, onSelect, onOpen, onDelete }) {
  const detail = [connection.host, connection.appFolder].filter(Boolean).join(" · ");
  return (
    <li className={selected ? "conn-item selected" : "conn-item"} style={{ borderLeftColor: connection.color || "#3b82f6" }}>
      <button type="button" onClick={onSelect} onDoubleClick={onOpen}>
        <strong>{connection.label || "New connection"}</strong>
        {detail ? <small>{detail}</small> : null}
      </button>
      <button type="button" className="conn-delete" aria-label="Delete connection" onClick={onDelete}>×</button>
    </li>
  );
}
