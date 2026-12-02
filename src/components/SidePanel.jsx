import ConnectionManager from "./ConnectionManager.jsx";
import FolderFlyout from "./FolderFlyout.jsx";
import HistoryFlyout from "./HistoryFlyout.jsx";
import LogFlyout from "./LogFlyout.jsx";
import RuntimeFlyout from "./RuntimeFlyout.jsx";
import SnippetFlyout from "./SnippetFlyout.jsx";
import useLogs from "../useLogs.js";

export default function SidePanel({ workspace }) {
  const logs = useLogs(workspace);
  if (workspace.panel === "folder") {
    return (
      <FolderFlyout
        path={workspace.path}
        recent={workspace.recent}
        onPath={workspace.setPath}
        onBrowse={workspace.browse}
        onInspect={() => workspace.inspectLocal(workspace.path)}
        onPick={workspace.pickPath}
      />
    );
  }
  if (workspace.panel === "ssh") {
    return <ConnectionManager workspace={workspace} />;
  }
  if (workspace.panel === "runtime") {
    return (
      <RuntimeFlyout
        mode={workspace.mode}
        onMode={workspace.setMode}
        probe={workspace.result?.project || workspace.probe}
      />
    );
  }
  if (workspace.panel === "history") {
    return <HistoryFlyout history={workspace.history} onPick={workspace.recall} />;
  }
  if (workspace.panel === "snippets") {
    return (
      <SnippetFlyout
        title={workspace.snippetTitle}
        snippets={workspace.snippets}
        onTitle={workspace.setSnippetTitle}
        onSave={workspace.saveSnippet}
        onPick={workspace.setCode}
      />
    );
  }
  if (workspace.panel === "logs") {
    return <LogFlyout report={logs.report} error={logs.error} loading={logs.loading} onOpen={logs.load} />;
  }
  return null;
}
