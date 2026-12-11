// Fork: Node's own .env loading, in place of dotenv; the environment's values win over the file's, as with dotenv
try {
  process.loadEnvFile()
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}
