export default function LogFileOption({ file, checked, onToggle }) {
  return (
    <label className="log-file-option">
      <input type="checkbox" checked={checked} onChange={() => onToggle(file.path)} />
      <span>{file.name}</span>
    </label>
  );
}
