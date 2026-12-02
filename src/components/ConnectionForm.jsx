import { useRef } from "react";
import ConnectionColors from "./ConnectionColors.jsx";
import ConnectionField from "./ConnectionField.jsx";
import SudoPasswordField from "./SudoPasswordField.jsx";
import { homeUser } from "../lib/sshSessions.js";

export default function ConnectionForm({
  session, hosts, notice, busy, sudoStored, onChange, onPickConfig, onSave, onStoreSudoPassword, onForgetSudoPassword, onTest, onConnect,
}) {
  const flushSudo = useRef(async () => {});
  async function run(action) {
    try {
      await flushSudo.current();
      action();
    } catch {
      // The session hook already reports the Keychain error.
    }
  }
  return (
    <form className="conn-form" onSubmit={(event) => { event.preventDefault(); run(onSave); }}>
      <header>
        <h2>{session.label || "New connection"}</h2>
        <div>
          <button type="button" disabled={busy} onClick={() => run(onTest)}>Test</button>
          <button type="button" disabled={busy} onClick={() => run(onConnect)}>Connect</button>
          <button type="submit" className="conn-save" disabled={busy}>Save</button>
        </div>
      </header>
      {notice ? <p className="conn-notice">{notice}</p> : null}
      <ConnectionField label="SSH config" hint="Preload a host from ~/.ssh/config.">
        <select value={session.configAlias || ""} onChange={(event) => onPickConfig(event.target.value)}>
          <option value="">Choose...</option>
          {hosts.map((item) => <option key={item.alias} value={item.alias}>{item.alias}</option>)}
        </select>
      </ConnectionField>
      <ConnectionField label="Label">
        <span className="conn-label">
          <input value={session.label} placeholder="my-app (Production)" onChange={(event) => onChange({ label: event.target.value })} />
          <ConnectionColors color={session.color} onChange={(color) => onChange({ color })} />
        </span>
      </ConnectionField>
      <ConnectionField label="Host">
        <span className="conn-host">
          <input value={session.host} placeholder="Host (IP address)" onChange={(event) => onChange({ host: event.target.value })} />
          <input value={session.port} placeholder="22" onChange={(event) => onChange({ port: event.target.value })} />
        </span>
      </ConnectionField>
      <ConnectionField label="Username">
        <input value={session.username} placeholder="user" onChange={(event) => onChange({ username: event.target.value })} />
      </ConnectionField>
      <ConnectionField label="Remote folder" hint={folderHint(session)}>
        <span className="conn-label">
          <input value={session.appFolder} placeholder="/home/user/app" onChange={(event) => onChange({ appFolder: event.target.value })} />
        </span>
      </ConnectionField>
      {runsAsOwner(session) ? (
        <SudoPasswordField
          sessionId={session.id}
          username={session.username.trim()}
          owner={homeUser(session.appFolder)}
          stored={sudoStored}
          onStore={onStoreSudoPassword}
          onForget={onForgetSudoPassword}
          flushRef={flushSudo}
        />
      ) : null}
      <ConnectionField label="Private key">
        <input value={session.privateKey} placeholder="~/.ssh/id_ed25519" onChange={(event) => onChange({ privateKey: event.target.value })} />
      </ConnectionField>
      <ConnectionField label="PHP binary" hint="Path to PHP on the remote server.">
        <input value={session.phpBinary} placeholder="php" onChange={(event) => onChange({ phpBinary: event.target.value })} />
      </ConnectionField>
    </form>
  );
}

function runsAsOwner(session) {
  const owner = homeUser(session.appFolder);
  const login = (session.username || "").trim();
  return Boolean(owner && login && owner !== login);
}

function folderHint(session) {
  const owner = homeUser(session.appFolder);
  const login = (session.username || "").trim();
  if (!owner || !login || owner === login) {
    return "";
  }
  return `SSH login stays ${login}. PHP runs as ${owner}.`;
}
