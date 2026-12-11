// Fork: messages for the next page (req.flash), in place of connect-flash, unmaintained since 2013, which Node 26 warns
// about (util.isArray). req.flash(type, message) queues a message, and req.flash(type) takes that type's messages, as
// connect-flash did and passport expects. Taking them when there are none writes nothing into the session, which every
// page does, so a visitor who only reads pages has no session stored.
export default function flash(req, _res, next) {
  req.flash = function (type, message) {
    const queued = this.session.flash
    if (message === undefined) {
      const messages = queued?.[type] ?? []
      if (messages.length) {
        delete queued[type]
        if (!Object.keys(queued).length) delete this.session.flash
      }
      return messages
    }
    const queue = (this.session.flash ??= {})
    return (queue[type] ??= []).push(message)
  }
  next()
}
