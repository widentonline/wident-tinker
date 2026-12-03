import DumpView from "./DumpView.jsx";
import ErrorView from "./ErrorView.jsx";

export default function OutputBody({ result, output }) {
  if (result?.error) {
    return <ErrorView error={result.error} />;
  }
  if (result?.format === "html") {
    return <DumpView html={output} />;
  }
  return <pre>{output || "Run some PHP."}</pre>;
}
