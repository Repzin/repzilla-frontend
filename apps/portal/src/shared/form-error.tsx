import { errorMessage, isApiError } from '@repzin/api';

export function FormError({ error }: { error: unknown }) {
  if (!error) return null;
  const validation = isApiError(error)
    ? [...error.formErrors, ...Object.values(error.fieldErrors).flat()].join(' ')
    : '';
  return (
    <p role="alert" className="text-sm font-medium text-danger">
      {validation || errorMessage(error)}
    </p>
  );
}
