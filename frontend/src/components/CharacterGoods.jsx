import React, { useState } from "react";
import ProductCard from "./ProductCard";

export default function CharacterGoods({ products, characterId, obtainedIds, onToggle }) {
  const [filter, setFilter] = useState("");
  const groups = new Map();
  for (const product of products ?? []) {
    if (!product.character_ids.includes(characterId)) continue;
    if (!groups.has(product.prod_type)) groups.set(product.prod_type, []);
    groups.get(product.prod_type).push(product);
  }
  const selection = groups.has(filter) ? filter : "";
  const visible = [...groups].filter(([type]) => !selection || type === selection);
  const obtained = new Set(obtainedIds);

  return (
    <section className="character-goods" aria-label="Goods">
      <div className="goods-heading">
        <h2>Merchandise</h2>
        {groups.size > 1 && (
          <select aria-label="Filter goods by type" value={selection} onChange={event => setFilter(event.target.value)}>
            <option value="">All types</option>
            {[...groups.keys()].map(type => <option key={type} value={type}>{type}</option>)}
          </select>
        )}
      </div>
      {products === null ? <p className="note">Upload a merchandise catalog in Data management to see goods here.</p> :
        !groups.size && <p className="note">No goods for this character in the loaded catalog.</p>}
      {visible.map(([type, goods]) => (
        <section className="goods-group" key={type}>
          <h3 lang="ja">{type} <small>{goods.length}</small></h3>
          <div className="goods-grid">
            {goods.map(product => (
              <ProductCard key={product.product_id} product={product}
                obtained={obtained.has(product.product_id)} onToggle={onToggle} />
            ))}
          </div>
        </section>
      ))}
    </section>
  );
}
