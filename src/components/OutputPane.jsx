import { useState } from "react";
import CopyButton from "./CopyButton.jsx";
import DumpView from "./DumpView.jsx";
import ErrorView from "./ErrorView.jsx";
import QueryList from "./QueryList.jsx";
import { formatDuration } from "../lib/format.js";
import { queriesText, resultText } from "../lib/resultText.js";

export default function OutputPane({ result, error }) {
  const [tab, setTab] = useState("output");
  const output = result?.output || "";
  const queries = result?.queries || [];
  return (
    <section className="output-pane">
      <div className="output-head">
        <span className="output-tabs">
          <button type="button" className={tab === "output" ? "active" : ""} onClick={() => setTab("output")}>Output</button>
          <button type="button" className={tab === "sql" ? "active" : ""} onClick={() => setTab("sql")}>
            SQL{queries.length ? ` ${queries.length}` : ""}
          </button>
        </span>
        <span className="output-tools">
          <CopyButton text={resultText(result)} label="Copy result" />
          <CopyButton text={queriesText(queries)} label="Copy SQL" />
          <span>{formatDuration(result?.duration_ms)}</span>
        </span>
      </div>
      {error ? <p className="error">{error}</p> : null}
      {result?.notice ? <p className="error">{result.notice}</p> : null}
      {tab === "sql" ? <QueryList queries={queries} /> : <OutputBody result={result} output={output} />}
    </section>
  );
}

function OutputBody({ result, output }) {
  if (result?.error) {
    return <ErrorView error={result.error} />;
  }
  if (result?.format === "html") {
    return <DumpView html={output} />;
  }
  return <pre>{output || "Run some PHP."}</pre>;
}
