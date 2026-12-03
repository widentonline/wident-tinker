import { useEffect, useState } from "react";
import { addTab, closeTab, loadDesk, patchDesk, saveDesk } from "./lib/workTabs.js";

export default function useWorkTabs(tablet) {
  const [desk, setDesk] = useState(() => loadDesk(tablet));
  useEffect(() => {
    saveDesk(desk);
  }, []);
  const active = desk.tabs.find((tab) => tab.id === desk.activeId) || desk.tabs[0];

  function patch(id, partial) {
    setDesk((current) => {
      const next = patchDesk(current, id, partial);
      saveDesk(next);
      return next;
    });
  }

  function open() {
    setDesk((current) => {
      const next = addTab(current, tablet);
      saveDesk(next);
      return next;
    });
  }

  function close(id) {
    setDesk((current) => {
      const next = closeTab(current, id, tablet);
      saveDesk(next);
      return next;
    });
  }

  function focus(id) {
    setDesk((current) => {
      if (!current.tabs.some((tab) => tab.id === id)) {
        return current;
      }
      const next = {
        ...current,
        activeId: id,
        tabs: current.tabs.map((tab) => (tab.id === id ? { ...tab, selection: "" } : tab)),
      };
      saveDesk(next);
      return next;
    });
  }

  return { active, close, focus, open, patch, tabs: desk.tabs };
}
