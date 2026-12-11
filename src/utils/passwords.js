import bcrypt from 'bcrypt'

// Fork: bcrypt, native and maintained, in place of bcrypt-nodejs, unmaintained since 2013, whose pure JavaScript
// froze the app for about 0.9 s per password on the Raspberry Pi; bcrypt hashes on another thread. Fields are made
// strings, since a field sent twice arrives as a list.

// bcrypt-nodejs's cost
const ROUNDS = 10

// Hashes are "$2a$", as bcrypt-nodejs made them, so an older version of the app can still check them
export async function hashPassword(password) {
  return bcrypt.hash(String(password ?? ''), await bcrypt.genSalt(ROUNDS, 'a'))
}

export function checkPassword(password, hash) {
  return bcrypt.compare(String(password ?? ''), hash)
}
