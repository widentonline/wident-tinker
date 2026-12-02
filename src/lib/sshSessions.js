const colors = ["#3b82f6", "#22c55e", "#eab308", "#f97316", "#ef4444", "#a855f7", "#14b8a6", "#e7ecf3"];

function blankStore() {
  return { groups: [{ id: "connections", name: "Connections", connections: [] }] };
}

function blankConnection() {
  return {
    id: String(Date.now()),
    label: "",
    color: colors[0],
    host: "",
    port: "22",
    username: "",
    appFolder: "",
    privateKey: "",
    phpBinary: "php",
    configAlias: "",
  };
}

function groupsOf(store) {
  return Array.isArray(store?.groups) ? store.groups : blankStore().groups;
}

function findConnection(store, id) {
  for (const group of groupsOf(store)) {
    const found = group.connections.find((item) => item.id === id);
    if (found) {
      return found;
    }
  }
  return null;
}

function addConnection(store) {
  const groups = groupsOf(store).map((group) => ({ ...group, connections: [...group.connections] }));
  const connection = blankConnection();
  groups[0] = { ...groups[0], connections: [connection, ...groups[0].connections] };
  return { store: { groups }, id: connection.id };
}

function addGroup(store) {
  const groups = groupsOf(store);
  return {
    groups: [...groups, { id: String(Date.now()), name: `Group ${groups.length + 1}`, connections: [] }],
  };
}

function updateConnection(store, id, patch) {
  return {
    groups: groupsOf(store).map((group) => ({
      ...group,
      connections: group.connections.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    })),
  };
}

function removeConnection(store, id) {
  return {
    groups: groupsOf(store).map((group) => ({
      ...group,
      connections: group.connections.filter((item) => item.id !== id),
    })),
  };
}

function homeUser(path) {
  const match = String(path || "").trim().match(/^\/home\/([^/]+)(?:\/|$)/);
  return match ? match[1] : "";
}

function leakedPasswords(store) {
  const found = [];
  for (const group of groupsOf(store)) {
    for (const item of group.connections || []) {
      if (typeof item?.sudoPassword === "string" && item.sudoPassword !== "") {
        found.push({ id: item.id, password: item.sudoPassword });
      }
    }
  }
  return found;
}

function missingSession(session) {
  if (!session?.host?.trim()) {
    return "Host is required.";
  }
  if (!session?.appFolder?.trim()) {
    return "Remote folder is required.";
  }
  return "";
}

function configPatch(host) {
  return {
    label: host.alias,
    configAlias: host.alias,
    host: host.hostname || host.alias,
    port: host.port ? String(host.port) : "22",
    username: host.user || "",
    privateKey: host.identity || "",
  };
}

export {
  addConnection,
  addGroup,
  blankStore,
  colors,
  configPatch,
  findConnection,
  groupsOf,
  homeUser,
  leakedPasswords,
  missingSession,
  removeConnection,
  updateConnection,
};
