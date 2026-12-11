// Fork: removes the compiled files whose source is gone, since tsc never deletes old output. A deleted module's file
// stayed in built/, older than every source, and the owner's deploy refuses a built/ older than its sources.
import fs from 'node:fs'
import path from 'node:path'

for (const file of fs.readdirSync('built', { recursive: true })) {
  if (!file.endsWith('.js')) continue
  const source = path.join('src', file.slice(0, -'.js'.length))
  if (!fs.existsSync(`${source}.ts`) && !fs.existsSync(`${source}.js`)) {
    fs.rmSync(path.join('built', file))
    console.log(`Removed built/${file}, whose source is gone`)
  }
}
