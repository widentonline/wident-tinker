function formatDuration(ms) {
  if (ms == null) {
    return "";
  }
  return `${ms} ms`;
}

function formatPhp(php) {
  if (!php) {
    return "PHP unknown";
  }
  const source = php.source ? ` via ${php.source}` : "";
  return `PHP ${php.version}${source}`;
}

function formatProject(project) {
  if (!project) {
    return "No project";
  }
  if (project.laravel_version) {
    const name = project.app_name ? ` · ${project.app_name}` : "";
    const env = project.environment ? ` · ${project.environment}` : "";
    return `Laravel ${project.laravel_version}${name}${env}`;
  }
  return project.kind;
}

export { formatDuration, formatPhp, formatProject };
