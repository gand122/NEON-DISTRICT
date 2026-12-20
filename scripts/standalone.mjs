import fs from 'node:fs'
let html = fs.readFileSync('dist/index.html', 'utf-8')
const asset = (path) => fs.readFileSync('dist/' + path, 'utf-8')
html = html
  .replace(
    /<link[^>]*href="([^"]+\.css)"[^>]*>/g,
    (_, p) => '<style>' + asset(p) + '</style>',
  )
  .replace(
    /<script[^>]*src="([^"]+\.js)"[^>]*><\/script>/g,
    (_, p) =>
      '<script type="module">' +
      asset(p).replace(/<\/script/gi, '<\\/script') +
      '</script>',
  )
const credits = [
  'node_modules/three/LICENSE',
  'NOTO-LICENSE.txt',
  'RESOURCES.md',
]
  .map((n) => fs.readFileSync(n, 'utf8'))
  .join('\n')
html = html.replace(
  '</body>',
  () =>
    '<template id="credits">' +
    credits.replaceAll('<', '&lt;') +
    '</template></body>',
)
if (/<(?:script|link)[^>]+(?:src|href)="\.\//.test(html))
  throw Error('External asset')
for (const doc of ['RESOURCES.md', 'NOTO-LICENSE.txt', 'THREE-LICENSE.txt'])
  fs.copyFileSync(doc, 'dist/' + doc)
for (const path of ['NEON-DISTRICT.html', 'dist/NEON-DISTRICT.html'])
  fs.writeFileSync(path, html)
console.log('Offline HTML', Buffer.byteLength(html), 'bytes')
