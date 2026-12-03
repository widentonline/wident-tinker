import AboutFlyout from "./AboutFlyout.jsx";
import ConnectionManager from "./ConnectionManager.jsx";
import FolderFlyout from "./FolderFlyout.jsx";
import HistoryFlyout from "./HistoryFlyout.jsx";
import RuntimeFlyout from "./RuntimeFlyout.jsx";
import SnippetFlyout from "./SnippetFlyout.jsx";

export default function SidePanel({ workspace }) {
  if (workspace.tablet && (workspace.panel === "folder" || workspace.panel === "runtime")) {
    return null;
  }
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
  if (workspace.panel === "about") {
    return <AboutFlyout onClose={() => workspace.togglePanel("about")} />;
  }
  return null;
}
