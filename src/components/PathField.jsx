export default function PathField({ path, onPath, onBrowse, onInspect }) {
  return (
    <div className="path-field">
      <input
        value={path}
        placeholder="Project directory"
        onChange={(event) => onPath(event.target.value)}
        onBlur={onInspect}
      />
      <button type="button" onClick={onBrowse}>Browse</button>
    </div>
  );
}
