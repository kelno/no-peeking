// Fork: the words of an error, for a message box. Routes flashed it five ways: the object itself, which the session
// stores as "{}"; `${error}`, which starts with "Error: "; its message; or a mix.
export function errorText(error) {
  return error?.message ?? String(error)
}
