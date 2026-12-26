// A shop on this machine, whose pages a gift's link leads to, as slow or broken as a test needs
import http from 'node:http'

export async function startShop() {
  const pages = new Map()
  let reading = 0
  let mostAtOnce = 0
  const server = http.createServer(async (req, res) => {
    const { body, delay } = pages.get(req.url)
    mostAtOnce = Math.max(mostAtOnce, ++reading)
    res.on('close', () => reading--)
    await new Promise((resolve) => setTimeout(resolve, delay))
    res.setHeader('content-type', 'text/html')
    res.end(body)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const serve = (body, delay = 0) => {
    const path = `/${pages.size + 1}`
    pages.set(path, { body, delay })
    return `http://127.0.0.1:${server.address().port}${path}`
  }
  return {
    // The address of a new page, for a gift
    page: (name, { delay } = {}) =>
      serve(`<meta property="og:title" content="${name}">`, delay),
    // The address of anything else
    serve,
    // How many pages were being read at the same moment, at most
    mostAtOnce: () => mostAtOnce,
    stop() {
      server.closeAllConnections()
      return new Promise((resolve) => server.close(resolve))
    },
  }
}
