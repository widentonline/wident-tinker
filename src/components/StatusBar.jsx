import { formatPhp, formatProject } from "../lib/format.js";

export default function StatusBar({ busy, phpList, probe, result }) {
  const php = result?.php || probe?.php || phpList[0];
  const project = result?.project || probe;
  return (
    <footer className="status">
      <span>{busy ? "Working" : "Ready"}</span>
      <span>{formatPhp(php)}</span>
      <span>{formatProject(project)}</span>
      <span>{php?.binary || ""}</span>
    </footer>
  );
}
