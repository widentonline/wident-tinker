import { useState } from "react";
import { copyText } from "../lib/copyText.js";

export default function CopyButton({ text, label }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const ok = await copyText(text);
    if (!ok) {
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  return (
    <button type="button" className="copy-btn" onClick={copy} disabled={!text}>
      {copied ? "Copied" : label}
    </button>
  );
}
