// The standalone edition embeds dynamic images in a JSON script. The web
// edition can cache individual files across visits.
const embedded = document.getElementById('embedded-art')
const images = embedded ? JSON.parse(embedded.textContent) : {}

export function spriteURL(name) {
  return images[name] ?? './assets/' + name + '.png'
}
