const keywords = [
  "abstract", "and", "array", "as", "break", "case", "catch", "class", "clone", "const",
  "continue", "declare", "default", "do", "echo", "else", "elseif", "empty", "enddeclare",
  "endfor", "endforeach", "endif", "endswitch", "endwhile", "enum", "exit", "extends",
  "false", "final", "finally", "fn", "for", "foreach", "function", "global", "goto", "if",
  "implements", "include", "include_once", "instanceof", "insteadof", "interface", "isset",
  "list", "match", "namespace", "new", "null", "or", "print", "private", "protected",
  "public", "readonly", "require", "require_once", "return", "static", "switch", "throw",
  "trait", "true", "try", "unset", "use", "var", "while", "xor", "yield",
];

const keywordPattern = new RegExp(`\\b(?:${keywords.join("|")})\\b`);

function registerPhpSnippet(monaco) {
  const known = monaco.languages.getLanguages().some((language) => language.id === "php-snippet");
  if (!known) {
    monaco.languages.register({ id: "php-snippet" });
    monaco.languages.setMonarchTokensProvider("php-snippet", monarch());
  }
  monaco.languages.setLanguageConfiguration("php-snippet", {
    comments: { lineComment: "//", blockComment: ["/*", "*/"] },
    brackets: [["{", "}"], ["[", "]"], ["(", ")"]],
    autoClosingPairs: [
      { open: "{", close: "}" },
      { open: "[", close: "]" },
      { open: "(", close: ")" },
      { open: '"', close: '"' },
      { open: "'", close: "'" },
    ],
    indentationRules: {
      increaseIndentPattern: /^.*(\{[^}"'`]*|\([^)"'`]*|\[[^\]"'`]*)$/,
      decreaseIndentPattern: /^\s*[}\])]/,
    },
  });
  monaco.editor.defineTheme("wident-dark", theme());
}

function monarch() {
  return {
    ignoreCase: false,
    tokenizer: {
      root: [
        [/\/\/.*$/, "comment.php"],
        [/#.*$/, "comment.php"],
        [/\/\*/, "comment.php", "@comment"],
        [/"/, "string.php", "@stringDouble"],
        [/'/, "string.php", "@stringSingle"],
        [/\$[A-Za-z_]\w*/, "variable.php"],
        [/__[A-Z]+__/, "constant.php"],
        [keywordPattern, "keyword.php"],
        [/\b\d[\d_]*(?:\.\d+)?\b/, "number.php"],
        [/([A-Za-z_\\][\w\\]*)(\s*)(\()/, ["function.php", "", "delimiter.parenthesis.php"]],
        [/[A-Za-z_\\][\w\\]*/, "identifier.php"],
        [/[{}]/, "delimiter.bracket.php"],
        [/[\[\]]/, "delimiter.array.php"],
        [/[()]/, "delimiter.parenthesis.php"],
        [/->|::|=>|\?->|\?\?/, "operator.php"],
        [/[+\-*/%=<>!&|^~?:;.,@\\]/, "operator.php"],
      ],
      comment: [
        [/[^*]+/, "comment.php"],
        [/\*\//, "comment.php", "@pop"],
        [/./, "comment.php"],
      ],
      stringDouble: [
        [/[^\\"]+/, "string.php"],
        [/\\./, "string.php"],
        [/"/, "string.php", "@pop"],
      ],
      stringSingle: [
        [/[^\\']+/, "string.php"],
        [/\\./, "string.php"],
        [/'/, "string.php", "@pop"],
      ],
    },
  };
}

function theme() {
  return {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "", foreground: "EAEAFD" },
      { token: "comment.php", foreground: "7D61FF", fontStyle: "italic" },
      { token: "string.php", foreground: "A4FFE0" },
      { token: "keyword.php", foreground: "FF66C4" },
      { token: "number.php", foreground: "FF8FE3" },
      { token: "function.php", foreground: "FF6188" },
      { token: "variable.php", foreground: "DCDCDC" },
      { token: "constant.php", foreground: "9A78FF" },
      { token: "identifier.php", foreground: "A3C1FF" },
      { token: "operator.php", foreground: "78DCE8" },
      { token: "delimiter.bracket.php", foreground: "FF66C4" },
      { token: "delimiter.array.php", foreground: "FF66C4" },
      { token: "delimiter.parenthesis.php", foreground: "EAEAFD" },
    ],
    colors: {
      "editor.foreground": "#EAEAFD",
      "editor.background": "#192436",
      "editor.selectionBackground": "#2e2857",
      "editor.lineHighlightBackground": "#2A2D49",
      "editorCursor.foreground": "#FF66C4",
      "editorLineNumber.foreground": "#6d7394",
      "editorLineNumber.activeForeground": "#EAEAFD",
    },
  };
}

export { registerPhpSnippet };
