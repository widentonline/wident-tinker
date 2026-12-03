import { useRef } from "react";
import Editor from "@monaco-editor/react";
import { registerPhpSnippet } from "../lib/phpSnippet.js";

export default function EditorPane({ code, onChange, onRun, onSelection }) {
  const runRef = useRef(onRun);
  const selectionRef = useRef(onSelection);
  runRef.current = onRun;
  selectionRef.current = onSelection;

  function mount(editor, monaco) {
    editor.onDidChangeCursorSelection(() => {
      const text = editor.getModel()?.getValueInRange(editor.getSelection()) ?? "";
      selectionRef.current(text);
    });
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current());
  }

  return (
    <section className="editor-pane">
      <Editor
        height="100%"
        language="php-snippet"
        theme="wident-dark"
        beforeMount={registerPhpSnippet}
        onMount={mount}
        value={code}
        onChange={(value) => onChange(value ?? "")}
        options={{
          fontSize: 15,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          fontLigatures: true,
          padding: { top: 12 },
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
          renderLineHighlight: "line",
          autoIndent: "full",
          tabSize: 4,
          insertSpaces: true,
          detectIndentation: false,
        }}
      />
    </section>
  );
}
