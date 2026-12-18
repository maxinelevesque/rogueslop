import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'

for (const name of ['index.html', 'main.js', 'style.css', 'three-LICENSE.txt', 'assets/title.png']) {
  assert.ok((await stat('dist/' + name)).size > 0, 'Empty build file ' + name)
}

// The download has to work without the server or a sibling assets directory.
const html = await readFile('dist/Rogueslop.html', 'utf8')
const markup = html.split('<script type="application/json"', 1)[0]
assert.ok(html.includes('<script type="module">'), 'Missing inline game code')
assert.ok(markup.includes('<style>'), 'Missing inline styles')
assert.ok(markup.includes('data:font/woff2;base64,'), 'Missing inline fonts')
assert.ok(!markup.includes('./assets/'), 'Offline markup still references the assets directory')
assert.ok(!markup.includes('./style.css') && !html.includes('src="./main.js"'), 'External bundle reference')
const embedded = html.match(/<script type="application\/json" id="embedded-art">([\s\S]+?)<\/script>/)
assert.ok(embedded, 'Missing offline artwork')
const art = JSON.parse(embedded[1])
for (const name of ['stone', 'floor', 'knight', 'slime']) {
  assert.match(art[name], /^data:image\/png;base64,/)
}
console.log('Web files and embedded offline assets verified.')
