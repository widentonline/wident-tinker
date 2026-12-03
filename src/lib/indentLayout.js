import { PAIRS } from "./indentTokens.js";

function shouldExpand(tokens, start, end) {
  let length = 0;
  let nested = false;
  let depth = 0;
  for (let index = start; index <= end; index += 1) {
    const value = tokens[index].value;
    length += value.length + 1;
    if (PAIRS[value]) {
      if (index !== start) {
        nested = true;
      }
      depth += 1;
    }
    if (value === ")" || value === "]" || value === "}") {
      depth -= 1;
    }
    if (depth > 1 && value === "{") {
      nested = true;
    }
  }
  return nested || length > 78;
}

function closureWrap(tokens, start, end) {
  let depth = 0;
  let commas = 0;
  let head = "";
  for (let index = start + 1; index < end; index += 1) {
    const value = tokens[index].value;
    if (PAIRS[value]) {
      depth += 1;
    }
    if (value === ")" || value === "]" || value === "}") {
      depth -= 1;
    }
    if (value === "," && depth === 0) {
      commas += 1;
    }
    if (!head && tokens[index].type !== "comment") {
      head = value;
    }
  }
  return commas === 0 && (head === "function" || head === "fn");
}

function groupEnd(tokens, start) {
  const stack = [];
  for (let index = start; index < tokens.length; index += 1) {
    const value = tokens[index].value;
    if (PAIRS[value]) {
      stack.push(PAIRS[value]);
      continue;
    }
    if ((value === ")" || value === "]" || value === "}") && stack.length > 0) {
      stack.pop();
      if (stack.length === 0) {
        return index;
      }
    }
  }
  return -1;
}

function markChains(tokens) {
  tokens.forEach((token, index) => {
    if (token.value === "->" || token.value === "?->") {
      token.chain = chainLength(tokens, index);
    }
  });
}

function chainLength(tokens, index) {
  const span = chainSpan(tokens, index);
  let depth = 0;
  let count = 0;
  for (let cursor = span.start; cursor < span.end; cursor += 1) {
    const value = tokens[cursor].value;
    if (PAIRS[value]) {
      depth += 1;
    } else if (value === ")" || value === "]" || value === "}") {
      depth -= 1;
    } else if (depth === 0 && (value === "->" || value === "?->")) {
      count += 1;
    }
  }
  return count;
}

function chainSpan(tokens, index) {
  let depth = 0;
  let start = 0;
  for (let cursor = index; cursor >= 0; cursor -= 1) {
    const found = stepBack(tokens[cursor].value, depth);
    depth = found.depth;
    if (found.stop) {
      start = cursor + 1;
      break;
    }
  }
  depth = 0;
  let end = tokens.length;
  for (let cursor = start; cursor < tokens.length; cursor += 1) {
    const found = stepForward(tokens[cursor].value, depth);
    depth = found.depth;
    if (found.stop) {
      end = cursor;
      break;
    }
  }
  return { start, end };
}

function stepBack(value, depth) {
  if (value === ")" || value === "]" || value === "}") {
    return { depth: depth + 1, stop: false };
  }
  if (PAIRS[value]) {
    return depth === 0 ? { depth, stop: true } : { depth: depth - 1, stop: false };
  }
  if (depth === 0 && (value === "," || value === ";" || value === "{" || value === "=>")) {
    return { depth, stop: true };
  }
  return { depth, stop: false };
}

function stepForward(value, depth) {
  if (PAIRS[value]) {
    return { depth: depth + 1, stop: false };
  }
  if (value === ")" || value === "]" || value === "}") {
    return depth === 0 ? { depth, stop: true } : { depth: depth - 1, stop: false };
  }
  if (depth === 0 && (value === "," || value === ";" || value === "{")) {
    return { depth, stop: true };
  }
  return { depth, stop: false };
}

export { closureWrap, groupEnd, markChains, shouldExpand };
