// A shop on this machine, whose pages a gift's link leads to, as slow or broken as a test needs
import http from 'node:http'

export async function startShop() {
  const pages = new Map()
  const server = http.createServer(async (req, res) => {
    const { title, delay } = pages.get(req.url)
    await new Promise((resolve) => setTimeout(resolve, delay))
    res.setHeader('content-type', 'text/html')
    res.end(`<title>${title}</title>`)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return {
    // The address of a new page
    page(title, { delay = 0 } = {}) {
      const path = `/${pages.size + 1}`
      pages.set(path, { title, delay })
      return `http://127.0.0.1:${server.address().port}${path}`
    },
    stop() {
      server.closeAllConnections()
      return new Promise((resolve) => server.close(resolve))
    },
  }
}
