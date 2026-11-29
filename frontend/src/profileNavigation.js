export function readMapMotion() {
  try {
    const preference = localStorage.getItem("atlas.motion");
    if (preference !== null) return preference === "on";
  } catch {
    // Use the system preference when storage is unavailable.
  }
  return !matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function animateProfileLink(event, character, crop, findPortrait, openProfile) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
      event.ctrlKey || event.shiftKey || event.altKey) return;

  const portrait = findPortrait();
  const image = portrait?.querySelector("img");
  if (!image || (image.complete && !image.naturalWidth)) return;
  const rect = portrait.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  event.preventDefault();
  openProfile({
    hash: event.currentTarget.hash,
    rect,
    crop,
    kind: image.dataset.artwork === "sd" ? "sd" : "main",
    radius: getComputedStyle(portrait).borderRadius,
    url: image.src,
    dimensions: { width: image.naturalWidth, height: image.naturalHeight },
    bounds: image.src === character.main_img ? character.standing_art_bounds : null,
  });
}
