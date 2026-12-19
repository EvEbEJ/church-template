import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

function positiveInt(value, fallback) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export default function useListing(type) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [retryCount, setRetryCount] = useState(0);
  const state = useMemo(() => {
    const when = searchParams.get('when') || (type === 'events' ? 'upcoming' : '');
    return {
      q: searchParams.get('q') || '',
      category: searchParams.get('category') || '',
      tag: searchParams.get('tag') || '',
      series: searchParams.get('series') || '',
      speaker: searchParams.get('speaker') || '',
      year: searchParams.get('year') || '',
      when,
      sort: searchParams.get('sort') || (type === 'events' && when === 'upcoming' ? 'oldest' : 'newest'),
      page: positiveInt(searchParams.get('page'), 1),
      limit: positiveInt(searchParams.get('limit'), 9),
    };
  }, [searchParams, type]);

  const updateParam = useCallback((key, value) => {
    const next = new URLSearchParams(searchParams);
    const defaultSort = type === 'events' && (next.get('when') || 'upcoming') === 'upcoming'
      ? 'oldest'
      : 'newest';
    const defaultValue = key === 'sort'
      ? defaultSort
      : key === 'when' && type === 'events'
        ? 'upcoming'
        : key === 'page'
          ? '1'
          : '';
    if (value == null || String(value) === '' || String(value) === defaultValue) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  }, [searchParams, setSearchParams, type]);

  useEffect(() => {
    setSearchInput(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchInput !== state.q) updateParam('q', searchInput);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, state.q, updateParam]);

  const clearAll = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    ['q', 'category', 'tag', 'series', 'speaker', 'year', 'sort', 'when', 'page', 'limit']
      .forEach((key) => next.delete(key));
    setSearchParams(next);
    setSearchInput('');
  }, [searchParams, setSearchParams]);

  const apiUrl = useMemo(() => {
    if (type === 'staff') return `/api/${type}`;
    const query = new URLSearchParams();
    ['page', 'limit', 'q', 'category', 'tag', 'series', 'speaker', 'year', 'sort']
      .forEach((key) => {
        const value = searchParams.get(key);
        if (value) query.set(key, value);
      });
    if (type === 'events') query.set('when', state.when || 'upcoming');
    return `/api/${type}?${query.toString()}`;
  }, [searchParams, state.when, type]);

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    fetch(apiUrl, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          const requestError = new Error(`Request failed (${response.status}). Please try again.`);
          requestError.status = response.status;
          throw requestError;
        }
        return response.json();
      })
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setError(requestError.message || 'Something went wrong. Please try again.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [apiUrl, retryCount]);

  return {
    clearAll,
    data,
    error,
    loading,
    retry: () => setRetryCount((count) => count + 1),
    searchInput,
    setSearchInput,
    setPage: (page) => updateParam('page', page),
    setParam: updateParam,
    state,
  };
}
