// Scan all JSX/JS files for lucide-react imports and validate them
import { readFileSync, readdirSync, statSync } from 'fs'
import { join, extname } from 'path'
import * as lucide from './node_modules/lucide-react/dist/esm/lucide-react.mjs'

const available = new Set(Object.keys(lucide))
const srcDir = './src'

function walkDir(dir) {
  const files = []
  for (const f of readdirSync(dir)) {
    const full = join(dir, f)
    if (statSync(full).isDirectory()) files.push(...walkDir(full))
    else if (['.jsx', '.js'].includes(extname(f))) files.push(full)
  }
  return files
}

let allGood = true
for (const file of walkDir(srcDir)) {
  const content = readFileSync(file, 'utf8')
  const match = content.match(/import\s*\{([^}]+)\}\s*from\s*['"]lucide-react['"]/)
  if (!match) continue
  const imports = match[1].split(',').map(s => s.trim()).filter(Boolean)
  const missing = imports.filter(name => !available.has(name) && !available.has(name + 'Icon'))
  if (missing.length > 0) {
    console.log(`MISSING in ${file.replace('./src/', '')}:`, missing.join(', '))
    allGood = false
  }
}
if (allGood) console.log('All lucide-react imports are VALID!')
