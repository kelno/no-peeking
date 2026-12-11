// The words of an error, for a message box. Flashing the error itself stores "{}" in the session, and
// `${error}` starts with "Error: ", so routes flash this instead.
export function errorText(error) {
  return error?.message ?? String(error)
}
