import React, { useState } from "react";
import MerchandiseIcon from "./MerchandiseIcon";
import ObtainedButton from "./ObtainedButton";

export default function ProductCard({
  product, kind = "merchandise", obtained = false, onToggle, onUnmarkEnd, showType = false,
}) {
  const [failedImage, setFailedImage] = useState(null);
  const name = product.prod_name ?? product.prod_type;
  const image = product.image_url !== failedImage ? product.image_url : null;

  return (
    <article className="goods-card" aria-label={name}>
      <div className="goods-image">
        {image ? (
          <img src={image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"
            onError={() => setFailedImage(image)} />
        ) : <MerchandiseIcon type={product.prod_type} />}
        {product.active === false && <span className="goods-status">Unavailable</span>}
      </div>
      <div className="goods-card-body">
        {showType && name !== product.prod_type && <small lang="ja">{product.prod_type}</small>}
        <strong className="goods-name" lang="ja">{name}</strong>
        {product.shop && <small lang="ja">{product.shop}</small>}
        {(onToggle || product.source_url) && (
          <div className="goods-card-footer">
            <div className="goods-card-meta">
              {onToggle && kind === "merchandise" &&
                (product.price ? <span lang="ja">{product.price}</span> : <small>Price unlisted</small>)}
              {product.source_url && (
                <a href={product.source_url} target="_blank" rel="noopener noreferrer"
                  aria-label={`View listing for ${name}`}>Listing</a>
              )}
            </div>
            {onToggle && (
              <ObtainedButton name={name} kind={kind} obtained={obtained}
                onToggle={() => onToggle(product.product_id)}
                onUnmarkEnd={onUnmarkEnd && (() => onUnmarkEnd(product.product_id))} />
            )}
          </div>
        )}
      </div>
    </article>
  );
}
