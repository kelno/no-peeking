// Loaded before the app (NODE_OPTIONS=--import), so that a test sees what happens when the database fails: a search for
// something holding "unlucky" and a save of the account "Unlucky" do
import PouchDB from 'pouchdb'

failWhen('put', ({ _id }) => _id === 'Unlucky')
failWhen('find', (query) => JSON.stringify(query).includes('unlucky'))

// PouchDB sets some methods on each database it opens and others on the prototype, so both are caught as they're set
function failWhen(method, isUnlucky) {
  const set = Symbol(method)
  Object.defineProperty(PouchDB.prototype, method, {
    set(real) {
      this[set] = real
    },
    get() {
      return (argument, ...rest) =>
        isUnlucky(argument)
          ? Promise.reject(new Error('The disk is full'))
          : this[set](argument, ...rest)
    },
  })
}
