import { useEffect, useState } from "react";
import { forgetSudoPassword, storeSudoPassword, sudoPasswordStored } from "./lib/api.js";
import { loadJson, saveJson } from "./lib/localStore.js";
import {
  addConnection,
  addGroup,
  blankStore,
  configPatch,
  findConnection,
  leakedPasswords,
  removeConnection,
  updateConnection,
} from "./lib/sshSessions.js";

const KEY = "wident-ssh-sessions";
const leakedOnLoad = captureLeaked();

export default function useSshSessions() {
  const [store, setStore] = useState(() => normalize(loadJson(KEY, blankStore())));
  const [selectedId, setSelectedId] = useState("");
  const [activeId, setActiveId] = useState("");
  const [notice, setNotice] = useState("");
  const [sudoStored, setSudoStored] = useState(false);

  function commit(next) {
    const stored = normalize(next);
    saveJson(KEY, stored);
    setStore(stored);
    return stored;
  }

  useEffect(() => {
    const batch = leakedOnLoad.splice(0);
    if (batch.length === 0) {
      return undefined;
    }
    let cancelled = false;
    (async () => {
      let failed = false;
      for (const item of batch) {
        try {
          await storeSudoPassword(item.id, item.password);
        } catch {
          failed = true;
        }
        item.password = "";
      }
      if (!cancelled && failed) {
        setNotice("Could not move the sudo password into Keychain. Enter it again.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedId || !("__TAURI_INTERNALS__" in window)) {
      setSudoStored(false);
      return undefined;
    }
    let cancelled = false;
    sudoPasswordStored(selectedId).then((value) => {
      if (!cancelled) {
        setSudoStored(Boolean(value));
      }
    }).catch(() => {
      if (!cancelled) {
        setSudoStored(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  function createConnection() {
    const created = addConnection(store);
    commit(created.store);
    setSelectedId(created.id);
    setNotice("");
  }

  function createGroup() {
    commit(addGroup(store));
  }

  function changeConnection(patch) {
    if (!selectedId) {
      return;
    }
    patchConnection(selectedId, patch);
  }

  function patchConnection(id, patch) {
    if (!id) {
      return;
    }
    commit(updateConnection(store, id, patch));
  }

  function pickConfig(host) {
    if (!host) {
      return;
    }
    changeConnection(configPatch(host));
  }

  async function saveSudoPassword(password) {
    if (!selectedId || !password) {
      return;
    }
    try {
      await storeSudoPassword(selectedId, password);
      setSudoStored(true);
      setNotice("Sudo password stored in Keychain.");
    } catch (err) {
      setNotice(errorMessage(err));
      throw err;
    }
  }

  async function forgetSudoPasswordFor(id) {
    const target = id || selectedId;
    if (!target) {
      return;
    }
    try {
      await forgetSudoPassword(target);
      if (target === selectedId) {
        setSudoStored(false);
        setNotice("Sudo password removed from Keychain.");
      }
    } catch (err) {
      setNotice(errorMessage(err));
    }
  }

  function deleteConnection(id) {
    forgetSudoPasswordFor(id);
    commit(removeConnection(store, id));
    if (selectedId === id) {
      setSelectedId("");
    }
    if (activeId === id) {
      setActiveId("");
    }
  }

  return {
    active: findConnection(store, activeId),
    changeConnection,
    patchConnection,
    createConnection,
    createGroup,
    deleteConnection,
    forgetSudoPassword: () => forgetSudoPasswordFor(selectedId),
    notice,
    pickConfig,
    saveSudoPassword,
    selected: findConnection(store, selectedId),
    selectedId,
    setActiveId,
    setNotice,
    setSelectedId,
    store,
    sudoStored,
  };
}

function captureLeaked() {
  const loaded = loadJson(KEY, blankStore());
  const found = leakedPasswords(loaded);
  if (found.length > 0) {
    saveJson(KEY, normalize(loaded));
  }
  return found;
}

function normalize(store) {
  const groups = Array.isArray(store?.groups) ? store.groups : blankStore().groups;
  return {
    groups: groups.map((group) => ({
      id: group.id,
      name: group.name || "Connections",
      connections: (Array.isArray(group.connections) ? group.connections : []).map(withoutSecret),
    })),
  };
}

function withoutSecret(item) {
  const connection = { ...item };
  delete connection.sudoPassword;
  return connection;
}

function errorMessage(err) {
  if (err && typeof err === "object" && typeof err.message === "string") {
    return err.message;
  }
  return String(err);
}
