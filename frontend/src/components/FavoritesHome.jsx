import React, { memo, useEffect, useRef, useState } from "react";
import { surnameFirst } from "../catalog";
import CharacterArtwork from "./CharacterArtwork";

const spotlightPause = 5200;
const slideDuration = 850;
const wrap = (value, length) => ((value % length) + length) % length;

const FavoriteArtwork = memo(CharacterArtwork);

export default function FavoritesHome({ favorites, motion, openProfile, profileOpen }) {
  const count = favorites.length;
  const [position, setPosition] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [slide, setSlide] = useState(null);
  const gesture = useRef(null);
  const suppressDragClick = useRef(false);
  const center = wrap(Math.round(position), count);
  const autoplay = motion && count > 1 && !hovered && !focused && !profileOpen && !dragging;

  useEffect(() => {
    if (!autoplay || slide) return;
    const timer = window.setTimeout(() => {
      setSlide({ from: position, to: Math.floor(position) + 1 });
    }, spotlightPause);
    return () => window.clearTimeout(timer);
  }, [autoplay, slide, position]);

  useEffect(() => {
    if (!slide) return;
    if (!motion || count < 2) {
      setPosition(slide.to);
      setSlide(null);
      return;
    }
    let frame;
    let started;
    function advance(now) {
      started ??= now;
      const progress = Math.min(1, (now - started) / slideDuration);
      if (progress === 1) {
        setPosition(slide.to);
        setSlide(null);
        return;
      }
      const eased = (1 - Math.cos(progress * Math.PI)) / 2;
      setPosition(slide.from + (slide.to - slide.from) * eased);
      frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [slide, motion, count]);

  function move(direction) {
    const next = Math.round(slide?.to ?? position) + direction;
    snapTo(next);
  }

  function snapTo(next) {
    if (motion && next !== position) setSlide({ from: position, to: next });
    else {
      setSlide(null);
      setPosition(next);
    }
  }

  function beginDrag(event) {
    if (event.button !== 0) return;
    suppressDragClick.current = false;
    if (count < 2) return;
    gesture.current = { id: event.pointerId, x: event.clientX, origin: position, moved: false };
  }

  function drag(event) {
    const start = gesture.current;
    if (!start || event.pointerId !== start.id) return;
    const distance = event.clientX - start.x;
    if (!start.moved && Math.abs(distance) < 5) return;
    if (!start.moved) {
      event.currentTarget.setPointerCapture(event.pointerId);
      start.moved = true;
      setSlide(null);
      setDragging(true);
    }
    setPosition(start.origin - distance / (event.currentTarget.clientWidth * 0.62));
  }

  function endDrag(event) {
    if (gesture.current?.id !== event.pointerId) return;
    if (gesture.current.moved) {
      suppressDragClick.current = true;
      snapTo(Math.round(position));
    }
    gesture.current = null;
    setDragging(false);
  }

  function activate(event, character) {
    if (event.detail > 0 && suppressDragClick.current) {
      event.preventDefault();
      suppressDragClick.current = false;
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setSlide(null);
    const hash = event.currentTarget.hash;
    const image = event.currentTarget.querySelector('img[data-artwork="sd"]');
    const rect = image?.getBoundingClientRect();
    if (motion && image?.naturalWidth && rect.width && rect.height) {
      openProfile({ hash, rect, radius: "0px", kind: "sd", url: image.currentSrc, character });
    } else {
      openProfile({ hash });
    }
  }

  return (
    <section className="favorites-home" aria-label="Favorite characters"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); if (!dragging) gesture.current = null; }}
      onFocus={() => setFocused(true)}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}>
      <div className="favorite-stage" data-dragging={dragging}
        onPointerDown={beginDrag} onPointerMove={drag} onPointerUp={endDrag}
        onPointerCancel={endDrag} onLostPointerCapture={endDrag}>
        <div className="favorite-light" aria-hidden="true" />
        {favorites.map((character, index) => {
          const offset = count === 1 ? 0 : wrap(index - position + count / 2, count) - count / 2;
          if (count > 5 && Math.abs(offset) >= 2.5) return null;
          const angle = offset * 2 * Math.PI / Math.min(count, 5);
          const depth = (1 + Math.cos(angle)) / 2;
          return (
            <a key={character.source_id} className="favorite-slide"
              href={"#character/" + character.source_id}
              aria-label={`Open ${character.name_ja}'s profile`}
              style={{
                "--slide-x": Math.sin(angle) * 88 + "%",
                "--slide-y": -18 + depth * 24 + "%",
                "--slide-scale": 0.45 + depth * 0.65,
                "--slide-light": 0.42 + depth * 0.58,
                zIndex: Math.round(depth * 100),
                opacity: count > 5 ? Math.min(1, depth * 6) : 1,
              }}
              onClick={event => activate(event, character)}
              onDragStart={event => event.preventDefault()}>
              <FavoriteArtwork character={character} preferSd decorative />
            </a>
          );
        })}
      </div>
      <div className="favorite-carousel-controls">
        {count > 1 && <button type="button" aria-label="Previous favorite" onClick={() => move(-1)}>‹</button>}
        <span aria-live={autoplay ? "off" : "polite"}>{surnameFirst(favorites[center])}</span>
        {count > 1 && <button type="button" aria-label="Next favorite" onClick={() => move(1)}>›</button>}
      </div>
    </section>
  );
}
