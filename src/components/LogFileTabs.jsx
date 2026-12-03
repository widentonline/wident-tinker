export default function LogFileTabs({ files, active, onPick }) {
  if (files.length === 0) {
    return null;
  }
  return (
    <div className="log-tabs" role="tablist">
      {files.map((file) => (
        <button
          key={file.path}
          type="button"
          role="tab"
          aria-selected={file.path === active}
          className={file.path === active ? "active" : ""}
          onClick={() => onPick(file.path)}
        >
          {file.name}
        </button>
      ))}
    </div>
  );
}
