export default function SshFields({
  host, hosts, remotePath, user, port, identity,
  onHost, onRemotePath, onUser, onPort, onIdentity, onConnect,
}) {
  return (
    <div className="ssh-fields">
      <select value={host} onChange={(event) => onHost(event.target.value)}>
        <option value="">SSH host</option>
        {hosts.map((item) => (
          <option key={item.alias} value={item.alias}>{item.alias}</option>
        ))}
      </select>
      <input value={host} placeholder="host" onChange={(event) => onHost(event.target.value)} />
      <input value={user} placeholder="user" onChange={(event) => onUser(event.target.value)} />
      <input value={port} placeholder="port" onChange={(event) => onPort(event.target.value)} />
      <input value={identity} placeholder="identity file" onChange={(event) => onIdentity(event.target.value)} />
      <input value={remotePath} placeholder="Remote project path" onChange={(event) => onRemotePath(event.target.value)} />
      <button type="button" onClick={onConnect}>Connect</button>
    </div>
  );
}
