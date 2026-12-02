import RailIcon from "./RailIcon.jsx";

const items = [
  { id: "run", label: "Run", icon: "run" },
  { id: "folder", label: "Working directory", icon: "folder" },
  { id: "ssh", label: "SSH connections", icon: "server" },
  { id: "runtime", label: "Runtime", icon: "stack" },
  { id: "history", label: "History", icon: "history" },
  { id: "snippets", label: "Snippets", icon: "bookmark" },
  { id: "logs", label: "Logs", icon: "logs" },
];

export default function IconRail({ panel, busy, hasSelection, onRun, onToggle }) {
  return (
    <nav className="rail" aria-label="Tools">
      {items.map((item) => {
        const label = item.id === "run" && hasSelection ? "Run selection" : item.label;
        return (
          <button
            key={item.id}
            type="button"
            className={panel === item.id ? "rail-btn active" : "rail-btn"}
            title={label}
            aria-label={label}
            disabled={item.id === "run" && busy}
            onClick={() => (item.id === "run" ? onRun() : onToggle(item.id))}
          >
            <RailIcon name={item.icon} />
          </button>
        );
      })}
    </nav>
  );
}
