import { useEffect, useRef } from "react";

export default function DumpView({ html }) {
  const root = useRef(null);

  useEffect(() => {
    const node = root.current;
    if (!node) {
      return;
    }
    node.querySelectorAll("samp.sf-dump-compact").forEach((samp) => {
      const note = samp.previousElementSibling;
      if (!note || note.querySelector(".dump-caret")) {
        return;
      }
      const caret = document.createElement("span");
      caret.className = "dump-caret";
      caret.textContent = " ▶";
      note.appendChild(caret);
    });
  }, [html]);

  function toggle(event) {
    const opener = event.target.closest(".sf-dump-note, .sf-dump-ellipsis, .sf-dump-key, .sf-dump-index");
    const samp = opener?.nextElementSibling?.tagName === "SAMP"
      ? opener.nextElementSibling
      : opener?.parentElement?.querySelector(":scope > samp");
    if (!samp) {
      return;
    }
    samp.classList.toggle("sf-dump-compact");
    samp.classList.toggle("sf-dump-expanded");
    const caret = opener.querySelector(".dump-caret");
    if (caret) {
      caret.textContent = samp.classList.contains("sf-dump-compact") ? " ▶" : " ▼";
    }
    event.preventDefault();
  }

  return <div className="dump" ref={root} onClick={toggle} dangerouslySetInnerHTML={{ __html: html }} />;
}
