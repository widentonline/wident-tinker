export default function RuntimeFlyout({ mode, onMode, probe }) {
  return (
    <div className="flyout">
      <h2>Runtime</h2>
      <label>
        Where code runs
        <select value={mode} onChange={(event) => onMode(event.target.value)}>
          <option value="local">Local PHP</option>
          <option value="ssh">SSH</option>
        </select>
      </label>
      <p>{probe?.laravel_version ? `Laravel ${probe.laravel_version}` : "Open a project to detect Laravel."}</p>
    </div>
  );
}
