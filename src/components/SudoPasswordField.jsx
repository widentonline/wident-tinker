import { useEffect, useState } from "react";
import ConnectionField from "./ConnectionField.jsx";

export default function SudoPasswordField({ sessionId, username, owner, stored, onStore, onForget, flushRef }) {
  const [draft, setDraft] = useState("");
  useEffect(() => {
    setDraft("");
  }, [sessionId]);

  async function storeDraft() {
    if (!draft) {
      return;
    }
    await onStore(draft);
    setDraft("");
  }

  useEffect(() => {
    if (!flushRef) {
      return undefined;
    }
    flushRef.current = storeDraft;
    return () => {
      flushRef.current = async () => {};
    };
  });

  return (
    <ConnectionField label="Sudo password" hint={`Password for ${username}. PHP runs as ${owner}. Kept in the macOS Keychain.`}>
      <span className="conn-label">
        <input
          type="password"
          autoComplete="off"
          value={draft}
          placeholder={stored ? "Saved in Keychain" : ""}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => { storeDraft().catch(() => {}); }}
        />
        <button type="button" disabled={!draft} onMouseDown={(event) => event.preventDefault()} onClick={storeDraft}>Store</button>
        {stored ? <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={onForget}>Remove</button> : null}
      </span>
    </ConnectionField>
  );
}
