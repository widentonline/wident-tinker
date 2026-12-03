import { closureWrap, groupEnd, markChains, shouldExpand } from "./indentLayout.js";
import { PAIRS, tokenize } from "./indentTokens.js";

const PAREN_WORDS = new Set(["if", "elseif", "foreach", "for", "while", "switch", "catch", "match", "fn", "function"]);
const BINARY = new Set(["=", "=>", "==", "===", "!=", "!==", "<=", ">=", "<", ">", "&&", "||", "+", "*", "/", "%", ".", "?", ":", "??", "??=", "+=", "-=", "*=", "/=", ".=", "<=>"]);
const ALT_OPEN = new Set(["if", "foreach", "for", "while", "switch"]);
const ALT_CLOSE = new Set(["endif", "endforeach", "endfor", "endwhile", "endswitch"]);
const AFTER_BRACE = new Set(["else", "elseif", "catch", "finally", ",", ")", "]", ";", ":"]);

function indentCode(source) {
  const tokens = tokenize(source);
  if (tokens.length === 0) {
    return "";
  }
  markChains(tokens);
  const ctx = { out: "", indent: 0, atLineStart: true, prev: null, flat: false, paren: 0, altWord: "", hang: false };
  let index = 0;
  while (index < tokens.length) {
    const before = index;
    index = writeAt(tokens, index, ctx);
    if (index <= before) {
      index = before + 1;
    }
    const written = tokens[index - 1];
    if (!ctx.flat && breakAfter(written, tokens[index])) {
      ctx.atLineStart = true;
      ctx.hang = false;
    }
  }
  const text = ctx.out.replace(/[ \t]+\n/g, "\n").replace(/[ \t]+$/g, "").replace(/\n{3,}/g, "\n\n");
  if (text.trim() === "") {
    return "";
  }
  return text.endsWith("\n") ? text : `${text}\n`;
}

function writeAt(tokens, index, ctx) {
  const token = tokens[index];
  if (token.type === "comment" && token.ownLine) {
    ctx.atLineStart = true;
    ctx.hang = false;
    writePiece(ctx, token);
    ctx.atLineStart = true;
    return index + 1;
  }
  if (PAIRS[token.value]) {
    return writeGroup(tokens, index, ctx);
  }
  if (ALT_CLOSE.has(token.value)) {
    ctx.indent = Math.max(0, ctx.indent - 1);
    ctx.atLineStart = true;
    ctx.hang = false;
    writePiece(ctx, token);
    return index + 1;
  }
  if (token.value === ":" && ctx.paren === 0 && ALT_OPEN.has(ctx.altWord)) {
    writePiece(ctx, token);
    ctx.indent += 1;
    ctx.atLineStart = true;
    ctx.altWord = "";
    return index + 1;
  }
  if ((token.value === "->" || token.value === "?->") && !ctx.flat && token.chain >= 2) {
    ctx.atLineStart = true;
    ctx.hang = true;
  }
  writePiece(ctx, token);
  if (ALT_OPEN.has(token.value)) {
    ctx.altWord = token.value;
  }
  return index + 1;
}

function writeGroup(tokens, index, ctx) {
  const end = groupEnd(tokens, index);
  if (end <= index) {
    writePiece(ctx, tokens[index]);
    return index + 1;
  }
  const open = tokens[index].value;
  const expand = open === "{" || (!ctx.flat && !closureWrap(tokens, index, end) && shouldExpand(tokens, index, end));
  if (!expand) {
    const flat = ctx.flat;
    ctx.flat = true;
    writeFlat(tokens, index, end, ctx);
    ctx.flat = flat;
    return end + 1;
  }
  writePiece(ctx, tokens[index]);
  ctx.indent += 1;
  ctx.atLineStart = true;
  ctx.hang = false;
  let cursor = index + 1;
  while (cursor < end) {
    if (tokens[cursor].value === ",") {
      writePiece(ctx, tokens[cursor]);
      ctx.atLineStart = true;
      ctx.hang = false;
      cursor += 1;
      continue;
    }
    cursor = writeAt(tokens, cursor, ctx);
  }
  ctx.indent = Math.max(0, ctx.indent - 1);
  ctx.atLineStart = true;
  ctx.hang = false;
  writePiece(ctx, tokens[end]);
  return end + 1;
}

function writeFlat(tokens, start, end, ctx) {
  let cursor = start;
  while (cursor <= end) {
    const token = tokens[cursor];
    if (cursor !== start && PAIRS[token.value]) {
      cursor = writeGroup(tokens, cursor, ctx);
      continue;
    }
    writePiece(ctx, token);
    cursor += 1;
  }
}

function writePiece(ctx, token) {
  if (token.value === "(" || token.value === "[") {
    ctx.paren += 1;
  }
  if ((token.value === ")" || token.value === "]") && ctx.paren > 0) {
    ctx.paren -= 1;
  }
  const tightColon = token.value === ":" && ctx.paren === 0 && ALT_OPEN.has(ctx.altWord);
  if (ctx.atLineStart) {
    ctx.out = ctx.out.replace(/[ \t]+$/, "");
    if (ctx.out.length > 0 && !ctx.out.endsWith("\n")) {
      ctx.out += "\n";
    }
    ctx.out += "    ".repeat(ctx.indent + (ctx.hang ? 1 : 0));
    ctx.atLineStart = false;
    ctx.hang = false;
  } else if (!tightColon && needsSpace(ctx.prev, token)) {
    ctx.out += " ";
  }
  ctx.out += token.value;
  ctx.prev = token;
}

function needsSpace(prev, token) {
  if (!prev) {
    return false;
  }
  if (token.type === "comment" || prev.type === "comment") {
    return true;
  }
  if (token.value === "->" || token.value === "?->" || token.value === "::") {
    return false;
  }
  if (prev.value === "->" || prev.value === "?->" || prev.value === "::") {
    return false;
  }
  if (token.value === "(") {
    return PAREN_WORDS.has(prev.value);
  }
  if (token.value === "{" && prev.value !== "{") {
    return true;
  }
  if (token.value === "," || token.value === ";" || token.value === ")" || token.value === "]" || token.value === "}") {
    return false;
  }
  if (prev.value === "(" || prev.value === "[" || prev.value === "{" || prev.value === "!" || prev.value === "@") {
    return false;
  }
  if (prev.value === "," || prev.value === ";") {
    return token.value !== ")";
  }
  if (prev.value === "}" && token.type === "word") {
    return true;
  }
  if (token.value === "[" && ["return", "echo", "print", "yield"].includes(prev.value)) {
    return true;
  }
  if (token.value === "++" || token.value === "--" || prev.value === "++" || prev.value === "--") {
    return false;
  }
  if ((token.value === "-" || token.value === "+" || token.value === "!") && unary(token, prev)) {
    return prev.type === "word";
  }
  if (BINARY.has(token.value) || BINARY.has(prev.value) || token.value === "-" || prev.value === "-") {
    return true;
  }
  if (prev.type === "word" && (token.type === "word" || token.type === "string" || token.type === "number")) {
    return true;
  }
  if ((prev.type === "string" || prev.type === "number") && token.type === "word") {
    return true;
  }
  return false;
}

function unary(token, prev) {
  if (!prev) {
    return true;
  }
  return ["(", "[", ",", "=", "==", "===", "!=", "&&", "||", "return", "echo", "print", "case", "=>"].includes(prev.value) || prev.type === "op";
}

function breakAfter(token, next) {
  if (!token) {
    return false;
  }
  if (token.value === ";") {
    return true;
  }
  if (token.value === "}" && (!next || !AFTER_BRACE.has(next.value))) {
    return true;
  }
  return false;
}

export { indentCode };
