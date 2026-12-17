const thumbs = {
  pantheon: "./assets/thumbs/pantheon.png",
  "notre-dame": "./assets/thumbs/notre-dame.png",
  "florence-cathedral": "./assets/thumbs/florence-cathedral.png",
  versailles: "./assets/thumbs/versailles.png",
  neuschwanstein: "./assets/thumbs/neuschwanstein.png",
  "pisa-cathedral": "./assets/thumbs/pisa-cathedral.png",
};

export function plate(slug) {
  const src = thumbs[slug];
  if (!src) return "";
  return `<img src="${src}" alt="" width="1440" height="960" decoding="async">`;
}
