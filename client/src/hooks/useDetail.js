import { useEffect, useState } from 'react';

export default function useDetail(type, slug) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError(null);
    setLoading(true);

    fetch(`/api/${type}/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          let message = `Request failed (${response.status}). Please try again.`;
          try {
            const result = await response.json();
            if (result.error) message = result.error;
          } catch (parseError) {
            if (parseError.name !== 'SyntaxError') throw parseError;
          }
          const requestError = new Error(message);
          requestError.status = response.status;
          throw requestError;
        }
        return response.json();
      })
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [retryCount, slug, type]);

  return {
    data,
    error,
    loading,
    retry: () => setRetryCount((count) => count + 1),
  };
}
