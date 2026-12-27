import { useEffect, useState } from 'react';

async function request(path, signal) {
  const response = await fetch(path, { signal });
  if (!response.ok) {
    const error = new Error(`Request failed (${response.status}). Please try again.`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

export const getInfo = (signal) => request('/api/info', signal);
export const getGiving = (signal) => request('/api/giving', signal);
export const getMinistries = (signal) => request('/api/ministries', signal);
export const getPages = (signal) => request('/api/pages', signal);
export const getSermons = (signal) => request('/api/sermons?limit=3', signal);
export const getEvents = (signal) => request('/api/events?when=upcoming&limit=3', signal);
export const getPage = (slug, signal) => request(`/api/pages/${encodeURIComponent(slug)}`, signal);
export const getAdminPagePreview = (slug, signal) => request(
  `/api/admin/pages/${encodeURIComponent(slug)}/preview`,
  signal,
).then((result) => result.page);

export function useApi(fetcher) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError(null);
    setLoading(true);

    fetcher(controller.signal)
      .then(setData)
      .catch((requestError) => {
        if (requestError?.name !== 'AbortError') {
          setError(
            requestError instanceof Error
              ? requestError
              : new Error('Something went wrong. Please try again.'),
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [fetcher]);

  return { data, error, loading };
}
