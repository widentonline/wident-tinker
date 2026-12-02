const START = /^\[(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2})\]\s+[^\s.]+\.(EMERGENCY|ALERT|CRITICAL|ERROR|WARNING|NOTICE|INFO|DEBUG):\s?(.*)$/;

function parseLog(text) {
  const entries = [];
  let current = null;
  for (const line of String(text || "").split(/\r?\n/)) {
    const match = line.match(START);
    if (match) {
      if (current) {
        entries.push(current);
      }
      current = { time: match[1], level: match[2], message: match[3], lines: [] };
      continue;
    }
    if (line.trim() === "" && !current) {
      continue;
    }
    if (!current) {
      current = { time: "", level: "INFO", message: line, lines: [] };
      continue;
    }
    current.lines.push(line);
  }
  if (current) {
    entries.push(current);
  }
  return entries;
}

export { parseLog };
