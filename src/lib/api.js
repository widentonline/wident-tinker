import { invoke } from "@tauri-apps/api/core";

function listPhp() {
  return invoke("list_php");
}

function probeLocal(path) {
  return invoke("probe_local", { path });
}

function runLocal(path, code) {
  return invoke("run_local", { path, code });
}

function listSshHosts() {
  return invoke("list_ssh_hosts");
}

function probeSsh(request) {
  return invoke("probe_ssh", { request });
}

function runSsh(request) {
  return invoke("run_ssh", { request });
}

function logsLocal(path, file) {
  return invoke("logs_local", { path, file: file || null });
}

function logsSsh(request) {
  return invoke("logs_ssh", { request });
}

function storeSudoPassword(id, password) {
  return invoke("store_sudo_password", { id, password });
}

function sudoPasswordStored(id) {
  return invoke("sudo_password_stored", { id });
}

function forgetSudoPassword(id) {
  return invoke("forget_sudo_password", { id });
}

export {
  forgetSudoPassword,
  listPhp,
  logsLocal,
  logsSsh,
  listSshHosts,
  probeLocal,
  probeSsh,
  runLocal,
  runSsh,
  storeSudoPassword,
  sudoPasswordStored,
};
