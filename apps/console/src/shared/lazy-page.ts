import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';

/** A route whose screen loads on first visit, so it stays out of the initial bundle. */
export const lazyPage = (load: () => Promise<ComponentType>): Pick<RouteObject, 'lazy'> => ({
  lazy: async () => ({ Component: await load() }),
});
