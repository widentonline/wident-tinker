export default function ErrorView({ error }) {
  const snippet = error.snippet || [];
  const frames = error.frames || [];
  const at = error.file ? `${error.file}${error.line ? `:${error.line}` : ""}` : "";
  return (
    <div className="fault">
      <p className="fault-class">{error.class}</p>
      <pre className="fault-message">{error.message}</pre>
      {error.cause ? (
        <p className="fault-cause">
          <span>{error.cause.class}</span>
          {error.cause.message}
        </p>
      ) : null}
      {at ? <p className="fault-at">at {at}</p> : null}
      {snippet.length ? (
        <div className="fault-code">
          {snippet.map((row) => (
            <div key={row.line} className={row.hit ? "hit" : ""}>
              <span>{row.hit ? "→" : ""}</span>
              <span className="num">{row.line}</span>
              <span>{row.text}</span>
            </div>
          ))}
        </div>
      ) : null}
      {frames.length ? <FrameList frames={frames} /> : null}
    </div>
  );
}

function FrameList({ frames }) {
  let number = 0;
  return (
    <ol className="fault-frames">
      {frames.map((frame, index) => {
        if (frame.vendor) {
          return <li key={`vendor-${index}`}><span className="fault-vendor">+ {frame.vendor} vendor frames</span></li>;
        }
        number += 1;
        return <li key={`${frame.file}-${frame.line}-${index}`}><Frame frame={frame} number={number} /></li>;
      })}
    </ol>
  );
}

function Frame({ frame, number }) {
  return (
    <>
      <span className="fault-index">{number}</span>
      <span>{frame.file}{frame.line ? `:${frame.line}` : ""}</span>
      {frame.call ? <span className="fault-call">{frame.call}</span> : null}
    </>
  );
}
