import React, { useId, useState } from "react";
import { catalogSections } from "../collection";

export default function CatalogTabs({ label, sections = catalogSections, renderSection, activeTab, onSelect }) {
  const [localTab, setLocalTab] = useState(sections[0].key);
  const selected = activeTab ?? localTab;
  const setSelected = onSelect ?? setLocalTab;
  const id = useId();

  function selectTab(event, index) {
    const count = sections.length;
    let next;
    switch (event.key) {
      case "ArrowLeft": next = (index + count - 1) % count; break;
      case "ArrowRight": next = (index + 1) % count; break;
      case "Home": next = 0; break;
      case "End": next = count - 1; break;
      default: return;
    }
    event.preventDefault();
    setSelected(sections[next].key);
    event.currentTarget.parentElement.children[next].focus();
  }

  return (
    <div className="character-catalog">
      <div className="switch catalog-tabs" role="tablist" aria-label={label}>
        {sections.map(({ key, label: tabLabel }, index) => (
          <button type="button" key={key} id={id + "-" + key} role="tab"
            aria-selected={selected === key} aria-controls={id + "-panel-" + key}
            tabIndex={selected === key ? 0 : -1} onClick={() => setSelected(key)}
            onKeyDown={event => selectTab(event, index)}>{tabLabel}</button>
        ))}
      </div>
      {sections.map(section => (
        <div key={section.key} id={id + "-panel-" + section.key} role="tabpanel" tabIndex={0}
          aria-labelledby={id + "-" + section.key} hidden={selected !== section.key}>
          {renderSection(section, selected === section.key)}
        </div>
      ))}
    </div>
  );
}
