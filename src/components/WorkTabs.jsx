import WorkTab from "./WorkTab.jsx";

export default function WorkTabs({ tabs, activeId, onFocus, onClose, onRename, onCreate }) {
  return (
    <div className="work-tabs" role="tablist" aria-label="Sessions">
      {tabs.map((tab) => (
        <WorkTab
          key={tab.id}
          tab={tab}
          active={tab.id === activeId}
          onFocus={onFocus}
          onClose={onClose}
          onRename={onRename}
        />
      ))}
      <button type="button" className="work-add" aria-label="New tab" onClick={onCreate}>+</button>
    </div>
  );
}
