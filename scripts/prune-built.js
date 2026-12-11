// Fork: removes the compiled files whose source is gone, since tsc never deletes old output: Language.ts offers every
// file in built/languages, so a deleted language would still be offered, and a deleted module would still be run by
// whatever imports it by mistake. The browser's scripts in src/static are served as they are, so their old copies in
// built/static go too.
import fs from 'node:fs'
import path from 'node:path'

for (const file of fs.readdirSync('built', { recursive: true })) {
  if (!file.endsWith('.js')) continue
  const source = path.join('src', file.slice(0, -'.js'.length))
  const compiled =
    !file.startsWith(`static${path.sep}`) &&
    (fs.existsSync(`${source}.ts`) || fs.existsSync(`${source}.js`))
  if (!compiled) {
    fs.rmSync(path.join('built', file))
    console.log(`Removed built/${file}, whose source is gone`)
  }
}
