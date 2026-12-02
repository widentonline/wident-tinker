function runSource(code, selection) {
  return selection.trim() ? selection : code;
}

export { runSource };
