export default function ConnectionField({ label, hint, children }) {
  return (
    <div className="conn-row">
      <span>
        {label}
        {hint ? <small>{hint}</small> : null}
      </span>
      <span className="conn-control">{children}</span>
    </div>
  );
}
