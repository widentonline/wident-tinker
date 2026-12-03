import RailIcon from "./RailIcon.jsx";

const items = [
  { id: "run", label: "Run", icon: "run" },
  { id: "indent", label: "Indent code", icon: "indent" },
  { id: "folder", label: "Working directory", icon: "folder" },
  { id: "ssh", label: "SSH connections", icon: "server" },
  { id: "runtime", label: "Runtime", icon: "stack" },
  { id: "history", label: "History", icon: "history" },
  { id: "snippets", label: "Snippets", icon: "bookmark" },
  { id: "logs", label: "Logs", icon: "logs" },
];

const desktopOnly = new Set(["folder", "runtime"]);

function press(item, onRun, onIndent, onLogs, onToggle) {
  if (item.id === "run") {
    onRun();
    return;
  }
  if (item.id === "indent") {
    onIndent();
    return;
  }
  if (item.id === "logs") {
    onLogs();
    return;
  }
  onToggle(item.id);
}

export default function IconRail({ panel, busy, hasSelection, tablet, logsActive, onRun, onIndent, onToggle, onLogs }) {
  const visible = tablet ? items.filter((item) => !desktopOnly.has(item.id)) : items;
  return (
    <nav className="rail" aria-label="Tools">
      <div className="rail-tools">
      {visible.map((item) => {
        const label = item.id === "run" && hasSelection ? "Run selection" : item.label;
        const active = item.id === "logs" ? logsActive : panel === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={active ? "rail-btn active" : "rail-btn"}
            title={label}
            aria-label={label}
            disabled={item.id === "run" && busy}
            onClick={() => press(item, onRun, onIndent, onLogs, onToggle)}
          >
            <RailIcon name={item.icon} />
          </button>
        );
      })}
      </div>
      <button
        type="button"
        className={panel === "about" ? "rail-btn about active" : "rail-btn about"}
        title="About"
        aria-label="About"
        onClick={() => onToggle("about")}
      >
        <RailIcon name="about" />
      </button>
    </nav>
  );
}
