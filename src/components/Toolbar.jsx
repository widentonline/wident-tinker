import PathField from "./PathField.jsx";
import SshFields from "./SshFields.jsx";

export default function Toolbar({ workspace }) {
  return (
    <header className="toolbar">
      <div className="brand">Wident</div>
      <label className="mode">
        <span>Runtime</span>
        <select value={workspace.mode} onChange={(event) => workspace.setMode(event.target.value)}>
          <option value="local">Local</option>
          <option value="ssh">SSH</option>
        </select>
      </label>
      {workspace.mode === "local" ? (
        <PathField
          path={workspace.path}
          onPath={workspace.setPath}
          onBrowse={workspace.browse}
          onInspect={() => workspace.inspectLocal(workspace.path)}
        />
      ) : (
        <SshFields
          host={workspace.host}
          hosts={workspace.hosts}
          remotePath={workspace.remotePath}
          user={workspace.sshUser}
          port={workspace.sshPort}
          identity={workspace.sshIdentity}
          onHost={workspace.setHost}
          onRemotePath={workspace.setRemotePath}
          onUser={workspace.setSshUser}
          onPort={workspace.setSshPort}
          onIdentity={workspace.setSshIdentity}
          onConnect={workspace.connectSsh}
        />
      )}
      <button type="button" className="run" disabled={workspace.busy} onClick={workspace.run}>
        {workspace.busy ? "Running" : "Run"}
      </button>
    </header>
  );
}
