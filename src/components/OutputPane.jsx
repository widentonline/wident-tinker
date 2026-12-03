import CopyButton from "./CopyButton.jsx";
import LogFlyout from "./LogFlyout.jsx";
import LogsTab from "./LogsTab.jsx";
import OutputTab from "./OutputTab.jsx";
import { formatDuration } from "../lib/format.js";
import { queriesText, resultText } from "../lib/resultText.js";

export default function OutputPane({ result, error, tab, onTab, logsOpen, logs, onCloseLogs }) {
  const output = result?.output || "";
  const queries = result?.queries || [];
  const logsTab = tab === "logs";
  return (
    <section className="output-pane">
      <div className="output-head">
        <span className="output-tabs">
          <button type="button" className={tab === "output" ? "active" : ""} onClick={() => onTab("output")}>Output</button>
          <button type="button" className={tab === "sql" ? "active" : ""} onClick={() => onTab("sql")}>
            SQL{queries.length ? ` ${queries.length}` : ""}
          </button>
          {logsOpen ? <LogsTab active={logsTab} onOpen={() => onTab("logs")} onClose={onCloseLogs} /> : null}
        </span>
        {logsTab ? null : (
          <span className="output-tools">
            <CopyButton text={resultText(result)} label="Copy result" />
            <CopyButton text={queriesText(queries)} label="Copy SQL" />
            <span>{formatDuration(result?.duration_ms)}</span>
          </span>
        )}
      </div>
      {logsTab ? <LogFlyout report={logs.report} error={logs.error} loading={logs.loading} onOpen={logs.load} /> : <OutputTab tab={tab} result={result} error={error} output={output} queries={queries} />}
    </section>
  );
}
