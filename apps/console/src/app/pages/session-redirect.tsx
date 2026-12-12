import { Navigate } from 'react-router';
import { useConsoleSession } from '@repzin/auth';
import { ConsoleHome } from './console-home';

/** `/` for operators is the console home; everyone else is sent by RequireOperator. */
export function ConsoleHomePage() {
  const session = useConsoleSession();
  if (session.kind === 'invited') return <Navigate to="/accept-invite" replace />;
  if (session.kind === 'not-operator') return <Navigate to="/not-an-operator" replace />;
  return <ConsoleHome />;
}
