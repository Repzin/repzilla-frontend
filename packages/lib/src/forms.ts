type SetError = (
  name: string,
  error: { type: string; message: string },
  options?: { shouldFocus?: boolean },
) => void;

/**
 * Applies server field errors to a form. Keys are camelCase and match form field names.
 * Returns the messages it couldn't place, for a form-level Banner.
 */
export function applyServerErrors(
  setError: SetError,
  fieldErrors: Readonly<Record<string, readonly string[]>>,
  formErrors: readonly string[],
  knownFields: readonly string[],
): string[] {
  const leftover: string[] = [...formErrors];
  let focused = false;

  for (const [key, messages] of Object.entries(fieldErrors)) {
    if (key === '') {
      leftover.push(...messages);
      continue;
    }
    if (!knownFields.includes(key) || messages.length === 0) {
      leftover.push(...messages);
      continue;
    }
    setError(key, { type: 'server', message: messages.join(' ') }, { shouldFocus: !focused });
    focused = true;
  }
  return leftover;
}
