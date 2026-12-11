// Fork: the environment and _CC first, and only then the server. _CC reads the config and the database modules as it
// sets itself up, and when the server's own imports were siblings of it, Node 26 could evaluate them at the same time,
// so _CC read the config before it was set ("Cannot access 'default' before initialization").
import './env.js'
import './CC.js'

await import('./server.js')
