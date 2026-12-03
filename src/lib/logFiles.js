function splitSelection(selected) {
  return String(selected || "").split("\n").map((path) => path.trim()).filter(Boolean);
}

function selectionLabel(files, selected) {
  const paths = splitSelection(selected);
  if (paths.length === 0) {
    return "Select logs";
  }
  if (paths.length === 1) {
    const file = files.find((item) => item.path === paths[0]);
    return file ? file.name : paths[0];
  }
  return `${paths.length} logs`;
}

function toggleSelection(selected, path) {
  const paths = splitSelection(selected);
  const next = paths.includes(path) ? paths.filter((item) => item !== path) : [...paths, path];
  return next.join("\n");
}

export { splitSelection, selectionLabel, toggleSelection };
