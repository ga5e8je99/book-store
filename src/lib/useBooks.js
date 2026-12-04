'use client';

import { useEffect, useMemo, useState } from 'react';
import { groupBooks } from '../data/books';

// Loads the catalog from the API (PostgreSQL). Returns an empty list while
// loading or if the request fails, never made-up books.
export default function useBooks() {
  const [allBooks, setAllBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/books', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        if (j.status !== 'success') throw new Error(j.message || 'Failed to load books');
        setAllBooks(j.data.books);
      })
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, []);

  const groups = useMemo(() => groupBooks(allBooks), [allBooks]);
  return { allBooks, ...groups, loading, error };
}
