import api from './axios';

/**
 * Standard fetcher to be used with SWR.
 * Takes a URL (as a string) and fetches data using the configured axios instance.
 * Automatically extracts the `data` payload from the axios response.
 */
export const fetcher = async (url: string) => {
  const res = await api.get(url);
  return res.data;
};
