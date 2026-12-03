export default function LogsTab({ active, onOpen, onClose }) {
  return (
    <span className="output-tab-logs">
      <button type="button" className={active ? "active" : ""} onClick={onOpen}>Logs</button>
      <button type="button" className="tab-close" aria-label="Close logs" onClick={onClose}>×</button>
    </span>
  );
}
