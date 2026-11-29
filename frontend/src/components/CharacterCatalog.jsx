import React from "react";
import CatalogTabs from "./CatalogTabs";
import CharacterGoods from "./CharacterGoods";
import ProductCard from "./ProductCard";

function CharacterListings({ listings, characterId, section, obtainedIds, onToggle }) {
  const label = section.label.toLowerCase();
  if (listings === undefined) {
    return <p className="note">Upload a catalog in Data management to see {label} here.</p>;
  }
  const matches = listings.filter(listing => listing.character_ids.includes(characterId));
  if (!matches.length) return <p className="note">No {label} listed for this character.</p>;
  const obtained = new Set(obtainedIds);
  return (
    <div className="goods-grid">
      {matches.map(listing => (
        <ProductCard key={listing.product_id} product={listing} kind={section.key} showType
          obtained={obtained.has(listing.product_id)} onToggle={onToggle} />
      ))}
    </div>
  );
}

export default function CharacterCatalog({ catalog, characterId, collectionData, onToggle }) {
  function renderSection(section, selected) {
    const { key, field } = section;
    const toggle = id => onToggle(field, id);
    if (key === "merchandise") {
      return <CharacterGoods products={catalog?.merchandise ?? null} characterId={characterId}
        obtainedIds={collectionData[field]} onToggle={toggle} />;
    }
    return selected && (
      <CharacterListings listings={catalog?.[key]} characterId={characterId} section={section}
        obtainedIds={collectionData[field]} onToggle={toggle} />
    );
  }

  return <CatalogTabs label="Character catalog" renderSection={renderSection} />;
}
