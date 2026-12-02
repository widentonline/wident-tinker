import EditorPane from "./components/EditorPane.jsx";
import IconRail from "./components/IconRail.jsx";
import OutputPane from "./components/OutputPane.jsx";
import SidePanel from "./components/SidePanel.jsx";
import StatusBar from "./components/StatusBar.jsx";
import useWorkspace from "./useWorkspace.js";

export default function App() {
  const workspace = useWorkspace();

  return (
    <div className="app">
      <IconRail
        panel={workspace.panel}
        busy={workspace.busy}
        hasSelection={Boolean(workspace.selection.trim())}
        onRun={workspace.run}
        onToggle={workspace.togglePanel}
      />
      <div className="stage">
        <div className="panes">
          <EditorPane
            code={workspace.code}
            onChange={workspace.setCode}
            onRun={workspace.run}
            onSelection={workspace.setSelection}
          />
          <OutputPane result={workspace.result} error={workspace.error} />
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
