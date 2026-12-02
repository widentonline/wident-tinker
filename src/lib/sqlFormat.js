const RULES = [
  ["group by", "break"],
  ["order by", "break"],
  ["union all", "break"],
  ["insert into", "break"],
  ["left outer join", "break"],
  ["right outer join", "break"],
  ["left join", "break"],
  ["right join", "break"],
  ["inner join", "break"],
  ["cross join", "break"],
  ["select", "break"],
  ["from", "break"],
  ["where", "break"],
  ["having", "break"],
  ["limit", "break"],
  ["offset", "break"],
  ["union", "break"],
  ["join", "break"],
  ["values", "break"],
  ["update", "break"],
  ["delete", "break"],
  ["set", "break"],
  ["and", "indent"],
  ["or", "indent"],
  ["on", "indent"],
];

function formatSql(sql) {
  const source = String(sql || "").trim();
  let out = "";
  let quote = "";
  let depth = 0;
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quote) {
      out += char;
      if (char === "\\" && quote !== "`") {
        out += source[i + 1] || "";
        i += 1;
        continue;
      }
      if (char === quote) {
        if (quote === "'" && source[i + 1] === "'") {
          out += source[i + 1];
          i += 1;
          continue;
        }
        quote = "";
      }
      continue;
    }
    if (char === "'" || char === "\"" || char === "`") {
      quote = char;
      out += char;
      continue;
    }
    if (char === "(") {
      depth += 1;
    } else if (char === ")") {
      depth = Math.max(0, depth - 1);
    }
    const rule = depth === 0 ? ruleAt(source, i) : null;
    if (rule) {
      const word = source.slice(i, i + rule.word.length);
      if (out.trim()) {
        out = out.replace(/\s+$/, "");
        out += rule.kind === "indent" ? "\n  " : "\n";
      }
      out += word;
      i += word.length - 1;
      continue;
    }
    out += char;
  }
  return out.trim();
}

function ruleAt(source, index) {
  const slice = source.slice(index, index + 16).toLowerCase();
  const rule = RULES.find(([word]) => slice.startsWith(word) && boundary(source, index, word));
  return rule ? { word: rule[0], kind: rule[1] } : null;
}

function boundary(source, index, word) {
  return !wordChar(source[index - 1]) && !wordChar(source[index + word.length]);
}

function wordChar(char) {
  return Boolean(char && /[A-Za-z0-9_]/.test(char));
}

export { formatSql };
