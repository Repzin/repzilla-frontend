import { useEffect, useState } from 'react';
import { Navigate } from 'react-router';
import { useAuth } from '@repzin/auth';
import { FullScreenSpinner } from '@repzin/ui';

/**
 * The SDK finishes the code exchange by itself and `onRedirectCallback` navigates on.
 * This page only covers someone opening /callback with nothing to finish.
 */
export function CallbackPage() {
  const { user } = useAuth();
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), 1500);
    return () => clearTimeout(timer);
  }, []);
  if (waited) return <Navigate to={user ? '/' : '/sign-in'} replace />;
  return <FullScreenSpinner />;
}
