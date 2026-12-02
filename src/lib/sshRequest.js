function sshRequest({ host, path, code, user, port, identity, php, secretId, file }) {
  const parsedPort = Number(port);
  const binary = typeof php === "string" ? php.trim() : "";
  return {
    host,
    path,
    code: code || null,
    user: user || null,
    port: Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : null,
    identity: identity || null,
    php: binary && binary !== "php" ? binary : null,
    secret_id: secretId || null,
    file: file || null,
  };
}

export { sshRequest };
