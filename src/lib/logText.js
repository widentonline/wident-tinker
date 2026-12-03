const START = /^\[(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2})\]\s+[^\s.]+\.(EMERGENCY|ALERT|CRITICAL|ERROR|WARNING|NOTICE|INFO|DEBUG):\s?(.*)$/;
const FILE = /^# wident-log (.+)$/;

function parseLog(text) {
  const entries = [];
  let current = null;
  let file = "";
  for (const line of String(text || "").split(/\r?\n/)) {
    const marked = line.match(FILE);
    if (marked) {
      if (current) {
        entries.push(current);
      }
      current = null;
      file = marked[1];
      continue;
    }
    const match = line.match(START);
    if (match) {
      if (current) {
        entries.push(current);
      }
      current = { time: match[1], level: match[2], message: match[3], lines: [], file };
      continue;
    }
    if (line.trim() === "" && !current) {
      continue;
    }
    if (!current) {
      current = { time: "", level: "INFO", message: line, lines: [], file };
      continue;
    }
    current.lines.push(line);
  }
  if (current) {
    entries.push(current);
  }
  return entries;
}

function filterLogEntries(entries, query) {
  const needle = String(query || "").trim().toLowerCase();
  if (needle === "") {
    return entries;
  }
  return entries.filter((entry) => searchable(entry).includes(needle));
}

function searchable(entry) {
  const name = String(entry.file || "").split("/").pop();
  return [name, entry.level, entry.time, visibleMessage(entry)].join("\n").toLowerCase();
}

function visibleMessage(entry) {
  const body = (entry.lines || []).filter((line) => !isFrame(line));
  return [entry.message, ...body].filter((line) => String(line || "") !== "").join("\n");
}

function traceLines(entry) {
  return (entry.lines || []).filter(isFrame);
}

function isFrame(line) {
  const text = String(line || "").trim();
  return /^#\d+\b/.test(text) || text === "{main}";
}

function matchParts(text, query) {
  const source = String(text || "");
  const needle = String(query || "").trim().toLowerCase();
  if (needle === "") {
    return [{ text: source, hit: false }];
  }
  const lower = source.toLowerCase();
  const parts = [];
  let cursor = 0;
  let at = lower.indexOf(needle, cursor);
  while (at !== -1) {
    if (at > cursor) {
      parts.push({ text: source.slice(cursor, at), hit: false });
    }
    parts.push({ text: source.slice(at, at + needle.length), hit: true });
    cursor = at + needle.length;
    at = lower.indexOf(needle, cursor);
  }
  if (cursor < source.length || parts.length === 0) {
    parts.push({ text: source.slice(cursor), hit: false });
  }
  return parts;
}

function entriesForFile(entries, file, only) {
  return entries.filter((entry) => entry.file === file || (only && !entry.file));
}

function logEntryText(entry) {
  const trace = (entry.lines || []).join("\n").trim();
  const parts = [entry.level, entry.time, entry.message].filter((part) => String(part || "") !== "");
  if (trace) {
    parts.push(trace);
  }
  return parts.join("\n");
}

export { parseLog, filterLogEntries, entriesForFile, logEntryText, visibleMessage, traceLines, matchParts };
