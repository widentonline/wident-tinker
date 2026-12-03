const PAIRS = { "{": "}", "(": ")", "[": "]" };

function tokenize(source) {
  const text = String(source ?? "").replace(/\t/g, "    ");
  const tokens = [];
  let index = 0;
  let ownLine = true;
  while (index < text.length) {
    const char = text[index];
    const next = text[index + 1];
    if (char === " " || char === "\t") {
      index += 1;
      continue;
    }
    if (char === "\n" || char === "\r") {
      ownLine = true;
      index += char === "\r" && next === "\n" ? 2 : 1;
      continue;
    }
    const heredoc = readHeredoc(text, index);
    if (heredoc) {
      tokens.push({ type: "string", value: heredoc, ownLine });
      index += heredoc.length;
      ownLine = false;
      continue;
    }
    if (char === "/" && next === "/") {
      tokens.push(comment(text, index, "\n", ownLine));
      index += tokens[tokens.length - 1].value.length;
      ownLine = false;
      continue;
    }
    if (char === "#") {
      tokens.push(comment(text, index, "\n", ownLine));
      index += tokens[tokens.length - 1].value.length;
      ownLine = false;
      continue;
    }
    if (char === "/" && next === "*") {
      const end = text.indexOf("*/", index + 2);
      const value = text.slice(index, end === -1 ? text.length : end + 2);
      tokens.push({ type: "comment", value, ownLine });
      index += value.length;
      ownLine = false;
      continue;
    }
    if (char === "'" || char === '"') {
      const value = readString(text, index, char);
      tokens.push({ type: "string", value, ownLine });
      index += value.length;
      ownLine = false;
      continue;
    }
    const op = readOp(text, index);
    if (op) {
      tokens.push({ type: "op", value: op, ownLine });
      index += op.length;
      ownLine = false;
      continue;
    }
    if (PAIRS[char] || char === ")" || char === "]" || char === "}" || char === "," || char === ";") {
      tokens.push({ type: "punct", value: char, ownLine });
      index += 1;
      ownLine = false;
      continue;
    }
    const word = text.slice(index).match(/^\$?[A-Za-z_]\w*/);
    if (word) {
      tokens.push({ type: "word", value: word[0], ownLine });
      index += word[0].length;
      ownLine = false;
      continue;
    }
    const number = text.slice(index).match(/^\d[\d_]*(?:\.\d+)?/);
    if (number) {
      tokens.push({ type: "number", value: number[0], ownLine });
      index += number[0].length;
      ownLine = false;
      continue;
    }
    tokens.push({ type: "op", value: char, ownLine });
    index += 1;
    ownLine = false;
  }
  return tokens;
}

function comment(text, index, endMark, ownLine) {
  const end = text.indexOf(endMark, index);
  const value = text.slice(index, end === -1 ? text.length : end).trimEnd();
  return { type: "comment", value, ownLine };
}

function readString(text, index, quote) {
  let cursor = index + 1;
  while (cursor < text.length) {
    if (text[cursor] === "\\") {
      cursor += 2;
      continue;
    }
    if (text[cursor] === quote) {
      return text.slice(index, cursor + 1);
    }
    cursor += 1;
  }
  return text.slice(index);
}

function readHeredoc(text, index) {
  const open = text.slice(index).match(/^<<<\s*(['"]?)([A-Za-z_]\w*)\1?[ \t]*\r?\n/);
  if (!open) {
    return "";
  }
  const id = open[2];
  const body = text.slice(index + open[0].length);
  const close = body.match(new RegExp(`(?:^|\\n)[ \\t]*${id}\\b`));
  if (!close || close.index === undefined) {
    return "";
  }
  return text.slice(index, index + open[0].length + close.index + close[0].length);
}

function readOp(text, index) {
  const ops = ["?->", "??=", "<=>", "===", "!==", "??", "?:", "=>", "->", "::", "==", "!=", "<=", ">=", "&&", "||", "+=", "-=", "*=", "/=", ".=", "++", "--"];
  return ops.find((op) => text.startsWith(op, index)) || "";
}

export { PAIRS, tokenize };
