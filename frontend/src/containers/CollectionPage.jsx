import React, { useEffect, useState } from "react";
import { characterMatchesSearch, characters, groupByPrefecture, normalizeSearchText } from "../catalog";
import { collectionHash, collectionSections } from "../collection";
import CatalogTabs from "../components/CatalogTabs";
import CharacterLink from "../components/CharacterLink";
import Portrait from "../components/Portrait";
import FavoriteButton from "../components/FavoriteButton";
import VisitedButtons, { onsenVisitId } from "../components/VisitedButtons";
import ProductCard from "../components/ProductCard";

function PrefectureGroups({ members, renderMembers }) {
  return groupByPrefecture(members).map(([prefecture, group]) => (
    <section key={prefecture}>
      <h2 className="browse-group-heading" lang="ja">{prefecture}</h2>
      {renderMembers(group)}
    </section>
  ));
}

function matchesText(text, term) {
  return Boolean(text && normalizeSearchText(text).includes(term));
}

function matchesProduct(product, term) {
  return !term || [product.prod_name, product.prod_type, product.shop, product.product_id]
    .some(text => matchesText(text, term));
}

function CollectionListings({ section, obtainedIds, products, term, onToggle }) {
  const [leavingIds, setLeavingIds] = useState([]);
  // A filter can hide an exiting card before its animation-end event.
  useEffect(() => setLeavingIds([]), [term]);
  const ids = new Set(obtainedIds);
  const visibleProducts = products.filter(product => ids.has(product.product_id) || leavingIds.includes(product.product_id));
  const resolvedIds = new Set(visibleProducts.map(product => product.product_id));
  const unknownIds = obtainedIds.filter(id => !resolvedIds.has(id) && matchesText(id, term));
  const productMatches = new Set(visibleProducts.filter(product => matchesProduct(product, term)));
  const unassigned = visibleProducts.filter(product => !product.character_ids.length && productMatches.has(product));
  const matchingCharacters = new Set(characters
    .filter(character => characterMatchesSearch(character, term))
    .map(character => character.source_id));

  // A shared listing can appear under multiple characters, but has one saved ID.
  const productsByCharacter = new Map();
  for (const product of visibleProducts) {
    for (const id of product.character_ids) {
      if (!productMatches.has(product) && !matchingCharacters.has(id)) continue;
      if (!productsByCharacter.has(id)) productsByCharacter.set(id, []);
      productsByCharacter.get(id).push(product);
    }
  }
  const members = characters.filter(character => productsByCharacter.has(character.source_id));

  function finishRemoval(id) {
    setLeavingIds(current => current.filter(value => value !== id));
  }

  function toggleListing(id) {
    if (!onToggle(section.field, id)) return false;
    // Save immediately, but keep every copy visible until the clicked icon finishes.
    if (ids.has(id)) setLeavingIds(current => [...current, id]);
    else finishRemoval(id);
    return true;
  }

  function renderProduct(product) {
    return (
      <ProductCard
        key={product.product_id}
        product={product}
        kind={section.key}
        obtained={ids.has(product.product_id)}
        showType
        onToggle={toggleListing}
        onUnmarkEnd={finishRemoval}
      />
    );
  }

  return (
    <div className="browse-groups">
      {!members.length && !unassigned.length && !unknownIds.length && (
        <p>{term ? "No matching items." : `Nothing saved here yet. Open a character to add ${section.label.toLowerCase()}.`}</p>
      )}
      <PrefectureGroups members={members} renderMembers={group => group.map(character => (
        <section className="collection-group" key={character.source_id}>
          <div className="collection-character-heading">
            <h3>
              <a href={"#character/" + character.source_id}>
                <Portrait character={character} />
                {character.name_ja}
              </a>
            </h3>
            <div className="character-actions">
              <VisitedButtons character={character} />
              <FavoriteButton character={character} />
            </div>
          </div>
          <div className="goods-grid">{productsByCharacter.get(character.source_id).map(renderProduct)}</div>
        </section>
      ))} />
      {unassigned.length > 0 && (
        <section>
          <h2 className="browse-group-heading">{section.key === "merchandise" ? "Franchise goods" : "Unassigned " + section.label.toLowerCase()}</h2>
          <div className="goods-grid">{unassigned.map(renderProduct)}</div>
        </section>
      )}
      {unknownIds.length > 0 && (
        <section>
          <h2 className="browse-group-heading">Items missing from the catalog</h2>
          {unknownIds.map((id) => (
            <div className="product" key={id}>
              {id}
              <button type="button" onClick={() => onToggle(section.field, id)}>Remove</button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

function CollectionCharacters({ section, savedIds, term }) {
  const ids = new Set(savedIds);
  const favorites = section.key === "favorites";
  const members = favorites
    ? characters.filter(character => ids.has(character.source_id))
    : characters.map(character => ({
        ...character,
        // Show and search only the recorded onsens for characters with multiple locations.
        onsen_names: character.onsen_names.filter(name => ids.has(onsenVisitId(character.prefecture, name))),
      })).filter(character => character.onsen_names.length > 0);
  const matches = members.filter(character => characterMatchesSearch(character, term));

  if (!matches.length) {
    return <p>{term ? "No matching characters." : favorites ? "No favorites yet." : "No onsen visits yet."}</p>;
  }
  return (
    <div className="browse-groups">
      <PrefectureGroups members={matches} renderMembers={group => (
        <div className="list">
          {group.map(character => <CharacterLink key={character.source_id} character={character} detailed />)}
        </div>
      )} />
    </div>
  );
}

export default function CollectionPage({ catalog, collectionData, onToggle, activeTab }) {
  const [query, setQuery] = useState("");
  const term = normalizeSearchText(query);

  function renderSection(section, selected) {
    if (!selected) return null;
    const savedIds = collectionData[section.field];
    if (section.key === "favorites" || section.key === "visited") {
      return <CollectionCharacters section={section} savedIds={savedIds} term={term} />;
    }
    return <CollectionListings section={section} products={catalog?.[section.key] ?? []}
      obtainedIds={savedIds} onToggle={onToggle} term={term} />;
  }

  return (
    <>
      <div className="titlebar collection-titlebar">
        <h1>My collection</h1>
        <label className="search">
          <span aria-hidden="true">⚲</span>
          <input type="search" aria-label="Search my collection" placeholder="Search my collection…"
            value={query} onChange={event => setQuery(event.target.value)} />
        </label>
      </div>
      <CatalogTabs label="My collection" sections={collectionSections} renderSection={renderSection}
        activeTab={activeTab} onSelect={tab => { if (tab !== activeTab) location.hash = collectionHash(tab); }} />
    </>
  );
}
