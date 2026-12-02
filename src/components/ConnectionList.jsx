import { useState } from "react";
import ConnectionRow from "./ConnectionRow.jsx";
import { groupsOf } from "../lib/sshSessions.js";

export default function ConnectionList({
  store, selectedId, onSelect, onOpen, onCreate, onCreateGroup, onDelete,
}) {
  const [term, setTerm] = useState("");
  const needle = term.trim().toLowerCase();
  return (
    <aside className="conn-list">
      <div className="conn-actions">
        <button type="button" onClick={onCreate}>+ Connection</button>
        <button type="button" onClick={onCreateGroup}>+ Group</button>
      </div>
      <input value={term} placeholder="Search" onChange={(event) => setTerm(event.target.value)} />
      {groupsOf(store).map((group) => {
        const connections = group.connections.filter((item) => {
          const hay = `${item.label} ${item.host} ${item.appFolder}`.toLowerCase();
          return !needle || hay.includes(needle);
        });
        if (needle && connections.length === 0) {
          return null;
        }
        return (
          <section key={group.id}>
            <h3>{group.name}</h3>
            <ul>
              {connections.map((item) => (
                <ConnectionRow
                  key={item.id}
                  connection={item}
                  selected={item.id === selectedId}
                  onSelect={() => onSelect(item.id)}
                  onOpen={() => onOpen(item)}
                  onDelete={() => onDelete(item.id)}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </aside>
  );
}
