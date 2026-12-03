import { useEffect, useRef, useState } from "react";

export default function WorkTab({ tab, active, onFocus, onClose, onRename }) {
  const skip = useRef(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(tab.title);
  useEffect(() => {
    setDraft(tab.title);
  }, [tab.title]);

  function commit() {
    if (skip.current) {
      skip.current = false;
      return;
    }
    setEditing(false);
    onRename(tab.id, draft);
  }

  function cancel() {
    skip.current = true;
    setDraft(tab.title);
    setEditing(false);
  }

  return (
    <div
      className={active ? "work-tab active" : "work-tab"}
      role="tab"
      aria-selected={active}
      onClick={() => onFocus(tab.id)}
      onDoubleClick={() => setEditing(true)}
    >
      {editing ? (
        <input
          className="work-tab-name"
          value={draft}
          autoFocus
          aria-label="Tab name"
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            }
            if (event.key === "Escape") {
              cancel();
            }
          }}
        />
      ) : <span>{tab.title}</span>}
      <button type="button" className="tab-close" aria-label={`Close ${tab.title}`} onClick={(event) => { event.stopPropagation(); onClose(tab.id); }}>×</button>
    </div>
  );
}
