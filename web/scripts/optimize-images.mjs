// Convierte public/img/*.png a WebP (máx. 800 px de ancho) y borra el PNG.
// Antes de correrlo, restaurá los PNG originales:  git checkout -- public/img
// Uso (desde web/):  node scripts/optimize-images.mjs
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const DIR = path.resolve(process.cwd(), 'public', 'img')
const MAX_W = 800

let before = 0
let after = 0
for (const name of fs.readdirSync(DIR).filter((f) => f.toLowerCase().endsWith('.png'))) {
  const file = path.join(DIR, name)
  const input = fs.readFileSync(file)
  const output = await sharp(input)
    .resize({ width: MAX_W, withoutEnlargement: true })
    .webp({ quality: 82, effort: 6 })
    .toBuffer()
  fs.writeFileSync(path.join(DIR, name.replace(/\.png$/i, '.webp')), output)
  fs.unlinkSync(file)
  before += input.length
  after += output.length
  console.log(`${name}: ${(input.length / 1024).toFixed(0)} KB -> ${(output.length / 1024).toFixed(0)} KB (webp)`)
}
console.log(`Total: ${(before / 1048576).toFixed(2)} MB -> ${(after / 1048576).toFixed(2)} MB`)
