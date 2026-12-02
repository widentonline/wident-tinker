export default function SnippetFlyout({ title, snippets, onTitle, onSave, onPick }) {
  return (
    <div className="flyout">
      <h2>Snippets</h2>
      <input value={title} placeholder="Snippet name" onChange={(event) => onTitle(event.target.value)} />
      <button type="button" onClick={onSave}>Save current code</button>
      <ul>
        {snippets.map((item) => (
          <li key={item.id}>
            <button type="button" onClick={() => onPick(item.code)}>{item.title}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
