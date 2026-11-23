import { type RouteConfig, route } from '@react-router/dev/routes'

export default [
  route(':locale', 'routes/home.tsx'),
  route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig
