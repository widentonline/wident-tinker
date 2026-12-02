import { formatSql } from "./sqlFormat.js";

function resultText(result) {
  if (!result) {
    return "";
  }
  if (result.error) {
    return errorText(result.error);
  }
  if (result.format === "html") {
    return htmlToText(result.output);
  }
  return result.output || "";
}

function queriesText(queries) {
  return (queries || []).map((query) => formatSql(query.sql)).filter(Boolean).join("\n\n");
}

function errorText(error) {
  const lines = [error.class, error.message];
  if (error.cause) {
    lines.push("", error.cause.class, error.cause.message);
  }
  if (error.file) {
    lines.push("", `at ${error.file}${error.line ? `:${error.line}` : ""}`);
  }
  for (const row of error.snippet || []) {
    lines.push(`${row.hit ? ">" : " "} ${String(row.line).padStart(4, " ")} | ${row.text}`);
  }
  let number = 0;
  for (const frame of error.frames || []) {
    if (frame.vendor) {
      lines.push(`  + ${frame.vendor} vendor frames`);
      continue;
    }
    number += 1;
    lines.push(`  ${number}  ${frame.file || ""}${frame.line ? `:${frame.line}` : ""}`);
    if (frame.call) {
      lines.push(`      ${frame.call}`);
    }
  }
  return lines.filter((line) => line !== undefined).join("\n").trim();
}

function htmlToText(html) {
  if (!html || typeof DOMParser === "undefined") {
    return String(html || "").replace(/<[^>]+>/g, " ").replace(/\s+\n/g, "\n").trim();
  }
  return new DOMParser().parseFromString(html, "text/html").body.textContent.trim();
}

export { queriesText, resultText };
