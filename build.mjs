import { build, context } from 'esbuild'
import { cp, mkdir, copyFile } from 'node:fs/promises'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

// Single-file distribution. Inline the same compiled game, including fonts,
// so file:// play needs neither a local server nor cross-origin requests.
function standalone() {
  const read = (path) => readFileSync(path, 'utf8')
  const dataURL = (file) => {
    const mime = file.endsWith('.woff2') ? 'font/woff2' : 'image/png'
    return 'data:' + mime + ';base64,' + readFileSync(file).toString('base64')
  }
  const images = {}
  for (const file of readdirSync('assets')) {
    if (file.endsWith('.png') && !['orb.png', 'blade.png', 'title.png'].includes(file)) {
      images[file.slice(0, -4)] = dataURL('assets/' + file)
    }
  }
  const notices = [
    'dist/three-LICENSE.txt',
    ...readdirSync('assets/fonts')
      .filter((s) => s.endsWith('.txt'))
      .map((s) => 'assets/fonts/' + s),
  ]
  const scripts =
    '<script type="application/json" id="embedded-art">' +
    JSON.stringify(images) +
    '</script><script type="module">' +
    read('dist/main.js').replace(/<\/script/gi, '<\\/script') +
    '</script>'
  const html = read('index.html')
    .replace(/<link rel="preload"[^>]*>/g, '')
    .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + read('dist/style.css') + '</style>')
    .replace(/\.\/assets\/[\w/.-]+\.(?:png|woff2)/g, dataURL)
    .replace('<script type="module" src="./main.js"></script>', () => scripts)
    .replace('</body>', () => '<!--\n' + notices.map(read).join('\n') + '\n-->\n</body>')
  writeFileSync('dist/Rogueslop.html', html)
}

await mkdir('dist', { recursive: true })
await cp('assets', 'dist/assets', { recursive: true })
await copyFile('index.html', 'dist/index.html')
await copyFile('node_modules/three/LICENSE', 'dist/three-LICENSE.txt')
const options = {
  entryPoints: ['src/main.js', 'src/style.css'],
  outdir: 'dist',
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  external: ['assets/*', './assets/*'],
}
if (process.argv.includes('--serve')) {
  const ctx = await context(options)
  await ctx.watch()
  const { port } = await ctx.serve({ servedir: 'dist', host: '127.0.0.1', port: 5173 })
  console.log('Rogueslop at http://127.0.0.1:' + port)
} else {
  await build(options)
  standalone()
}
