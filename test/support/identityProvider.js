// An identity provider on this machine, for logging in through another site's account (OIDC)
import http from 'node:http'

export async function startIdentityProvider() {
  const encode = (value) =>
    Buffer.from(JSON.stringify(value)).toString('base64url')
  let account, issuer
  const server = http.createServer((_req, res) => {
    const now = Math.floor(Date.now() / 1000)
    const claims = {
      iss: issuer,
      sub: account,
      aud: 'client',
      iat: now,
      exp: now + 600,
    }
    res.setHeader('content-type', 'application/json')
    res.end(
      JSON.stringify({
        access_token: 'token',
        token_type: 'Bearer',
        id_token: `${encode({ alg: 'none' })}.${encode(claims)}.signature`,
      }),
    )
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  issuer = `http://127.0.0.1:${server.address().port}`
  return {
    env: {
      OIDC_ISSUER: issuer,
      OIDC_AUTHORIZATION_URL: `${issuer}/authorize`,
      OIDC_TOKEN_URL: `${issuer}/token`,
      OIDC_CLIENT_ID: 'client',
      OIDC_CLIENT_SECRET: 'secret',
    },
    // Goes to the provider from one of the app's addresses, and comes back as `name`, an account there
    async visit(browser, address, name) {
      account = name
      const response = await browser.send(address, { method: 'POST' })
      const asked = new URL(response.headers.get('location'))
      const back = new URL(asked.searchParams.get('redirect_uri'))
      back.searchParams.set('code', '1')
      back.searchParams.set('state', asked.searchParams.get('state'))
      return browser.get(back)
    },
    stop: () => new Promise((resolve) => server.close(resolve)),
  }
}
