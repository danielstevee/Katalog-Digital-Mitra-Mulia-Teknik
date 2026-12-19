import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { NotFoundPage, RouteErrorPage } from './components/RouteErrorPages'
import { routeTree } from './routeTree.gen'

export function getRouter() {
  const router = createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    defaultNotFoundComponent: NotFoundPage,
    defaultErrorComponent: RouteErrorPage,
    defaultOnCatch: (error, errorInfo) => {
      console.error('[route-error]', error, errorInfo.componentStack)
    },
  })

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
