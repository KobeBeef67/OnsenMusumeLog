import React from "react";

const rayAngles = [0, 45, 90, 135, 180, 225, 270, 315];

export default function RadialBurst({ onFinish }) {
  return (
    <span className="radial-burst" aria-hidden="true" onAnimationEnd={onFinish}>
      {rayAngles.map(angle => <span key={angle} style={{ "--ray-angle": angle + "deg" }} />)}
    </span>
  );
}
