// Base URL of the BookStore app that serves /api/*. Set NEXT_PUBLIC_STORE_API_URL
// (no trailing slash) in the dashboard's environment, for example
// https://your-bookstore.vercel.app. Defaults to the local store for development.
export const API_BASE = (process.env.NEXT_PUBLIC_STORE_API_URL || 'http://localhost:3000').replace(/\/$/, '');
