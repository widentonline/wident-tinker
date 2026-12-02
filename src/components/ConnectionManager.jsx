import ConnectionForm from "./ConnectionForm.jsx";
import ConnectionList from "./ConnectionList.jsx";

export default function ConnectionManager({ workspace }) {
  const session = workspace.selectedSession;
  return (
    <div className="conn-modal">
      <div className="conn-window" role="dialog" aria-label="Remote Connection Manager">
        <header className="conn-title">
          <h2>Remote Connection Manager</h2>
          <button type="button" onClick={() => workspace.togglePanel("ssh")}>Close</button>
        </header>
        <div className="conn-body">
          <ConnectionList
            store={workspace.sshStore}
            selectedId={workspace.selectedSessionId}
            onSelect={workspace.selectSession}
            onOpen={workspace.connectSession}
            onCreate={workspace.createConnection}
            onCreateGroup={workspace.createGroup}
            onDelete={workspace.deleteConnection}
          />
          {session ? (
            <ConnectionForm
              session={session}
              hosts={workspace.hosts}
              notice={workspace.sshNotice}
              busy={workspace.busy}
              onChange={workspace.changeConnection}
              onPickConfig={workspace.pickSshConfig}
              onSave={workspace.saveSession}
              sudoStored={workspace.sudoStored}
              onStoreSudoPassword={workspace.saveSudoPassword}
              onForgetSudoPassword={workspace.forgetSudoPassword}
              onTest={() => workspace.testSession(session)}
              onConnect={() => workspace.connectSession(session)}
            />
          ) : (
            <div className="conn-empty">
              <h3>Manage your connections</h3>
              <p>Click a connection to edit it. Double-click to connect. Each session keeps its own remote folder.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
