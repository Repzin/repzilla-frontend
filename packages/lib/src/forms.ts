/** Matches react-hook-form's `setError` for any form: the name type is whatever the form allows. */
type SetError<TName extends string> = (
  name: TName,
  error: { type: string; message: string },
  options?: { shouldFocus: boolean },
) => void;

/**
 * Applies server field errors to a form. Keys are camelCase and match form field names.
 * Returns the messages it couldn't place, for a form-level Banner.
 */
export function applyServerErrors<TName extends string>(
  setError: SetError<TName>,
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
    setError(
      key as TName,
      { type: 'server', message: messages.join(' ') },
      { shouldFocus: !focused },
    );
    focused = true;
  }
  return leftover;
}
