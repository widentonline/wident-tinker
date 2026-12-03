import EditorPane from "./components/EditorPane.jsx";
import IconRail from "./components/IconRail.jsx";
import OutputPane from "./components/OutputPane.jsx";
import SidePanel from "./components/SidePanel.jsx";
import StatusBar from "./components/StatusBar.jsx";
import WorkTabs from "./components/WorkTabs.jsx";
import useLogs from "./useLogs.js";
import useWorkspace from "./useWorkspace.js";

export default function App() {
  const workspace = useWorkspace();
  const logs = useLogs(workspace, workspace.logsOpen && workspace.outputTab === "logs");

  function openLogs() {
    if (workspace.logsOpen && workspace.outputTab === "logs") {
      workspace.setLogsOpen(false);
      workspace.setOutputTab("output");
      return;
    }
    workspace.setLogsOpen(true);
    workspace.setOutputTab("logs");
  }

  function closeLogs() {
    workspace.setLogsOpen(false);
    workspace.setOutputTab("output");
  }

  return (
    <div className={workspace.tablet ? "app tablet" : "app"}>
      <IconRail
        panel={workspace.panel}
        busy={workspace.busy}
        hasSelection={Boolean(workspace.selection.trim())}
        tablet={workspace.tablet}
        logsActive={workspace.logsOpen && workspace.outputTab === "logs"}
        onRun={workspace.run}
        onIndent={workspace.indentCode}
        onToggle={workspace.togglePanel}
        onLogs={openLogs}
      />
      <div className="stage">
        <WorkTabs
          tabs={workspace.tabs}
          activeId={workspace.tabId}
          onFocus={workspace.focusTab}
          onClose={workspace.closeTab}
          onRename={workspace.renameTab}
          onCreate={workspace.openTab}
        />
        <div className="panes">
          <EditorPane
            key={workspace.tabId}
            code={workspace.code}
            onChange={workspace.setCode}
            onRun={workspace.run}
            onSelection={workspace.setSelection}
          />
          <OutputPane
            result={workspace.result}
            error={workspace.error}
            tab={workspace.outputTab}
            onTab={workspace.setOutputTab}
            logsOpen={workspace.logsOpen}
            logs={logs}
            onCloseLogs={closeLogs}
          />
        </div>
        <SidePanel workspace={workspace} />
        <StatusBar
          busy={workspace.busy}
          phpList={workspace.phpList}
          probe={workspace.probe}
          result={workspace.result}
        />
      </div>
    </div>
  );
}
