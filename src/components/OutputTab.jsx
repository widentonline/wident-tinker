import QueryList from "./QueryList.jsx";
import OutputBody from "./OutputBody.jsx";

export default function OutputTab({ tab, result, error, output, queries }) {
  return (
    <>
      {error ? <p className="error">{error}</p> : null}
      {result?.notice ? <p className="error">{result.notice}</p> : null}
      {tab === "sql" ? <QueryList queries={queries} /> : <OutputBody result={result} output={output} />}
    </>
  );
}
