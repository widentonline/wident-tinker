import { historyTime } from "../lib/history.js";

export default function HistoryFlyout({ history, onPick }) {
  return (
    <div className="flyout">
      <h2>History</h2>
      <ul>
        {history.length === 0 ? <li className="history-empty">No runs yet.</li> : null}
        {history.map((item) => (
          <li key={item.id}>
            <button type="button" className="history-item" onClick={() => onPick(item)}>
              <time>{historyTime(item.at)}</time>
              <pre>{item.code.trim()}</pre>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
