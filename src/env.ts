// Fork: Node's own .env loading, in place of dotenv. The environment's values win over the file's, as with dotenv, but
// Node reads a little differently: an unquoted value ends at a #, and backtick quotes and a leading `export` are allowed.
try {
  process.loadEnvFile()
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}
