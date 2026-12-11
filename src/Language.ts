import fs from 'fs/promises'
import { AsyncLocalStorage } from 'async_hooks'

import * as nativeLanguage from './languages/en-us.js'
import config from './config/index.js'

const validLanguages = (await fs.readdir('built/languages')).map(
  (languageFilename) => languageFilename.split('.js')[0],
)

if (!validLanguages.includes(config.language)) {
  console.error(
    `Language ${config.language} is not supported. If you know this language and would like to translate Christmas Community, please ask for help doing so here: https://github.com/Wingysam/Christmas-Community/issues/new\nSupported languages: ${validLanguages.join(', ')}`,
  )
  process.exit(1)
}

// Fork: every language is loaded, and each request is served in its visitor's language when the site has all of
// it (languageMiddleware); `LANGUAGE` is the default, for every other visitor and outside requests. Upstream
// served everyone in `LANGUAGE`.
const languages = new Map()
for (const code of validLanguages) {
  languages.set(code, await import(`./languages/${code}.js`))
}

// A language is offered to visitors only when it has every string, since a missing one shows in English with a
// "not yet translated" note; most of upstream's translations lack the fork's strings.
const nativeKeys = Object.keys(nativeLanguage.strings)
const offeredLanguages = [...languages.keys()].filter(
  (code) =>
    code === config.language ||
    nativeKeys.every((key) => key in languages.get(code).strings),
)

// The browser's languages, most wanted first: the first one the site offers, exactly ("fr-fr") or by its main
// language ("fr-be" gets "fr-fr", the default first if it shares it)
export function pickLanguage(accepted: string[]) {
  for (const tag of accepted.map((tag) => tag.toLowerCase())) {
    if (tag === '*') return config.language
    if (offeredLanguages.includes(tag)) return tag
    const primary = tag.split('-')[0]
    const sameLanguage = offeredLanguages.filter(
      (code) => code.split('-')[0] === primary,
    )
    if (sameLanguage.includes(config.language)) return config.language
    if (sameLanguage.length) return sameLanguage[0]
  }
  return config.language
}

const requestLanguage = new AsyncLocalStorage<string>()

// Fork: a visitor may choose the language in the picker at the bottom of each page (routes/language), kept in a
// cookie that comes before the browser's languages, for a browser set up wrong or someone who wants another language
export const LANGUAGE_COOKIE = 'christmas_community.lang'

export function isOfferedLanguage(code: string) {
  return offeredLanguages.includes(code)
}

function chosenLanguage(req) {
  const code = String(req.cookies?.[LANGUAGE_COOKIE] ?? '').toLowerCase()
  return isOfferedLanguage(code) ? code : null
}

// Each offered language, named in itself ("Français", "English"), with its region only when another offered
// language shares its main one ("Français (Canada)")
export const languageChoices = offeredLanguages.map((code) => {
  const primary = code.split('-')[0]
  const shared = offeredLanguages.some(
    (other) => other !== code && other.split('-')[0] === primary,
  )
  let name = code
  try {
    name =
      new Intl.DisplayNames([code], { type: 'language' }).of(
        shared ? code : primary,
      ) ?? code
  } catch {
    // An engine without that language's names keeps the code
  }
  return { code, name: name[0].toLocaleUpperCase(code) + name.slice(1) }
})

export function languageMiddleware(req, res, next) {
  res.vary('Accept-Language')
  res.vary('Cookie')
  const chosen = chosenLanguage(req)
  const code = chosen ?? pickLanguage(req.acceptsLanguages())
  res.locals.language = code
  res.locals.chosenLanguage = chosen
  res.locals.languageChoices = languageChoices
  requestLanguage.run(code, next)
}

function currentCode() {
  return requestLanguage.getStore() ?? config.language
}

function currentLanguage() {
  return languages.get(currentCode())
}

const SECOND = 1000
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60 * 60 * SECOND],
  ['month', 30 * 24 * 60 * 60 * SECOND],
  ['day', 24 * 60 * 60 * SECOND],
  ['hour', 60 * 60 * SECOND],
  ['minute', 60 * SECOND],
  ['second', SECOND],
]

// Fork: how far a date is from now ("in 7 days", "2 hours ago"), in the request's language, in its largest whole unit.
// Upstream used moment, which is no longer developed.
export function fromNow(date) {
  const ms = new Date(date).getTime() - Date.now()
  const [unit, size] =
    UNITS.find(([, size]) => Math.abs(ms) >= size) ?? UNITS.at(-1)
  return new Intl.RelativeTimeFormat(currentCode()).format(
    Math.round(ms / size),
    unit,
  )
}

export default function lang(key, ...args) {
  const language = currentLanguage()
  const lang = language.strings[key]
  if (!lang) {
    const nativeString = nativeLanguage.strings[key] ?? key
    if (language.notTranslated) return language.notTranslated(nativeString)
    return nativeString
  }
  if (typeof lang === 'function') return lang(...args)
  return lang
}
