import SshFields from "./SshFields.jsx";

export default function ConnectionFlyout({ workspace }) {
  return (
    <div className="flyout">
      <h2>SSH connections</h2>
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
    </div>
  );
}
