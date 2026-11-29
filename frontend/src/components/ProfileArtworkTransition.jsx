import React, { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import CharacterArtwork from "./CharacterArtwork";
import { portraitCanvas } from "./Portrait";

function frameStyle(rect, radius) {
  return {
    left: rect.x + "px",
    top: rect.y + "px",
    width: rect.width + "px",
    height: rect.height + "px",
    borderRadius: radius,
  };
}

function imageStyle(crop, size, canvas) {
  const scaleX = size.width / crop.width;
  const scaleY = size.height / crop.height;
  return {
    left: -crop.x * scaleX + "px",
    top: -crop.y * scaleY + "px",
    width: canvas.width * scaleX + "px",
    height: canvas.height * scaleY + "px",
  };
}

function CroppedArtworkTransition({ flight, destination, host, closing, onFinish }) {
  const frame = useRef(null);
  const image = useRef(null);
  const startFrame = frameStyle(flight.rect, flight.radius);
  const startImage = imageStyle(flight.crop, flight.rect, portraitCanvas);

  useLayoutEffect(() => {
    if (!destination.current) return;

    const panel = destination.current.getBoundingClientRect();
    const canvas = flight.bounds
      ? { width: flight.bounds.imageWidth, height: flight.bounds.imageHeight }
      : flight.dimensions.width ? flight.dimensions : portraitCanvas;
    const whole = flight.bounds ?? { x: 0, y: 0, ...canvas };
    const scale = Math.min((panel.width - 2) / whole.width, (panel.height - 2) / whole.height);
    const width = whole.width * scale;
    const height = whole.height * scale;
    const end = {
      x: panel.x + (panel.width - width) / 2,
      y: panel.y + (panel.height - height) / 2,
      width,
      height,
    };

    // Move the cropped face to its position in the standing illustration,
    // then expand the mask while holding the underlying image in place.
    const face = {
      x: flight.crop.x * canvas.width / portraitCanvas.width,
      y: flight.crop.y * canvas.height / portraitCanvas.height,
      width: flight.crop.width * canvas.width / portraitCanvas.width,
      height: flight.crop.height * canvas.height / portraitCanvas.height,
    };
    const faceAtDestination = {
      x: end.x + (face.x - whole.x) * scale,
      y: end.y + (face.y - whole.y) * scale,
      width: face.width * scale,
      height: face.height * scale,
    };
    const timing = {
      duration: closing ? 420 : 650,
      direction: closing ? "reverse" : "normal",
      fill: "both",
    };
    const frames = frame.current.animate([
      { ...startFrame, easing: "ease-out" },
      { ...frameStyle(faceAtDestination, flight.radius), offset: 0.48, easing: "ease-in-out" },
      frameStyle(end, "0px"),
    ], timing);
    const artwork = image.current.animate([
      { ...startImage, easing: "ease-out" },
      { ...imageStyle(face, faceAtDestination, canvas), offset: 0.48, easing: "ease-in-out" },
      imageStyle(whole, end, canvas),
    ], timing);
    frames.finished.then(onFinish).catch(() => { /* Navigation canceled the transition. */ });
    return () => { frames.cancel(); artwork.cancel(); };
  // The flight and destination identify one animation. Its starting geometry is fixed.
  }, [flight, destination, closing, onFinish]);

  return createPortal(
    <div ref={frame} className="profile-transit-art" style={startFrame} aria-hidden="true">
      <img ref={image} src={flight.url} alt="" style={startImage} />
    </div>,
    host,
  );
}

function CrossfadeArtworkTransition({ flight, destination, host, closing, onFinish, compact, character }) {
  const frame = useRef(null);
  const source = useRef(null);
  const target = useRef(null);
  const start = frameStyle(flight.rect, flight.radius);
  const crop = flight.kind === "sd" ? null : flight.crop;
  const sourceStyle = crop && {
    width: (100 * portraitCanvas.width) / crop.width + "%",
    height: (100 * portraitCanvas.height) / crop.height + "%",
    left: (-100 * crop.x) / crop.width + "%",
    top: (-100 * crop.y) / crop.height + "%",
    objectFit: "fill",
  };

  useLayoutEffect(() => {
    const panel = destination.current.getBoundingClientRect();
    const timing = {
      duration: closing ? 420 : 650,
      direction: closing ? "reverse" : "normal",
      fill: "both",
      easing: "ease-in-out",
    };
    const move = frame.current.animate([start, frameStyle(panel, "12px")], timing);
    const fadeSource = source.current.animate([{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], timing);
    const fadeTarget = target.current.animate([{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1 }], timing);
    move.finished.then(onFinish).catch(() => { /* Navigation canceled the transition. */ });
    return () => { move.cancel(); fadeSource.cancel(); fadeTarget.cancel(); };
  }, [flight, destination, closing, onFinish, compact]);

  return createPortal(
    <div ref={frame} className="profile-transit-art profile-artwork-crossfade" style={start} aria-hidden="true">
      <img ref={source} src={flight.url} alt="" style={sourceStyle ?? undefined} />
      <div ref={target}>
        <CharacterArtwork character={character} preferSd={compact} decorative />
      </div>
    </div>,
    host,
  );
}

export default function ProfileArtworkTransition(props) {
  return props.compact || props.flight.kind === "sd"
    ? <CrossfadeArtworkTransition {...props} />
    : <CroppedArtworkTransition {...props} />;
}
