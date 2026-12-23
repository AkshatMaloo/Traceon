import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';

// Loads data when a page opens. Call reload() to fetch it again after a change.
export function useApi(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const reload = useCallback(
    () =>
      api(path)
        .then((result) => {
          setData(result);
          setError('');
        })
        .catch((err) => setError(err.message)),
    [path]
  );

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, reload };
}
