import React from "react";
import { collectionHash, collectionSections } from "../collection";
import TrackingIcon from "./TrackingIcon";

const stats = [
  ["favorites", "Favorites"],
  ["visited", "Onsens visited"],
  ["merchandise", "Merchandise obtained"],
  ["panels", "Panels visited"],
  ["collabs", "Collabs seen"],
];

function StatLinks({ collectionData, activeTab, showLabels }) {
  return stats.map(([kind, label]) => {
    const { field } = collectionSections.find(section => section.key === kind);
    const count = collectionData[field].length;
    return (
      <a key={kind} className="collection-stat" href={collectionHash(kind)}
        aria-label={`${label}: ${count}`} aria-current={activeTab === kind ? "page" : undefined}
        title={showLabels ? undefined : label}
        onClick={event => {
          if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
            event.currentTarget.closest("details")?.removeAttribute("open");
          }
        }}>
        <TrackingIcon kind={kind} />
        {showLabels && <span>{label}</span>}
        <b>{count}</b>
      </a>
    );
  });
}

export default function CollectionStats({ collectionData, activeTab }) {
  return (
    <nav className="collection-stats" aria-label="My collection">
      <div className="collection-stats-inline">
        <StatLinks collectionData={collectionData} activeTab={activeTab} />
      </div>
      <details className="collection-stats-dropdown">
        <summary>My Collection</summary>
        <div className="collection-stats-menu">
          <StatLinks collectionData={collectionData} activeTab={activeTab} showLabels />
        </div>
      </details>
    </nav>
  );
}
