import { useEffect } from 'react';
import { useAuth } from '@repzin/auth';
import { FullScreenSpinner } from '@repzin/ui';

/** WorkOS "Initiate login URI": start sign-in at once. */
export function LoginPage() {
  const { signIn } = useAuth();
  useEffect(() => {
    void signIn({ state: { returnTo: '/' } });
  }, [signIn]);
  return <FullScreenSpinner />;
}
