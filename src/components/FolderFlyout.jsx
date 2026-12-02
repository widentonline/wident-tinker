export default function FolderFlyout({ path, recent, onPath, onBrowse, onInspect, onPick }) {
  return (
    <div className="flyout">
      <h2>Working directory</h2>
      <input
        value={path}
        placeholder="Project directory"
        onChange={(event) => onPath(event.target.value)}
        onBlur={onInspect}
      />
      <button type="button" onClick={onBrowse}>Browse</button>
      <ul>
        {recent.map((item) => (
          <li key={item}>
            <button type="button" onClick={() => onPick(item)}>{item}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
