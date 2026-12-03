import { useEffect, useRef, useState } from "react";
import LogFileOption from "./LogFileOption.jsx";
import { selectionLabel, splitSelection } from "../lib/logFiles.js";

export default function LogFileMenu({ files, selected, disabled, onToggle }) {
  const root = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    function close(event) {
      if (root.current && !root.current.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  const paths = splitSelection(selected);

  return (
    <div className="log-file-menu" ref={root}>
      <button type="button" disabled={disabled || files.length === 0} onClick={() => setOpen((value) => !value)}>
        {selectionLabel(files, selected)}
      </button>
      {open ? (
        <div className="log-file-list">
          {files.map((file) => (
            <LogFileOption key={file.path} file={file} checked={paths.includes(file.path)} onToggle={onToggle} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
