import { useState, useCallback } from 'react';
import { AxiosError, AxiosRequestConfig } from 'axios';
import api from '../services/api';
import { useAuth } from './useAuth';

interface ApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

interface UseApiOptions {
  immediate?: boolean;
  onSuccess?: (data: any) => void;
  onError?: (error: string) => void;
}

export const useApi = <T = any>(
  url?: string,
  options: UseApiOptions = {}
) => {
  const { immediate = false, onSuccess, onError } = options;
  const { isAuthenticated } = useAuth();

  const [state, setState] = useState<ApiState<T>>({
    data: null,
    loading: false,
    error: null,
  });

  const execute = useCallback(
    async (
      requestUrl?: string,
      config?: AxiosRequestConfig
    ): Promise<T | null> => {
      if (!isAuthenticated) {
        const error = 'User not authenticated';
        setState(prev => ({ ...prev, error, loading: false }));
        onError?.(error);
        return null;
      }

      const finalUrl = requestUrl || url;
      if (!finalUrl) {
        const error = 'No URL provided';
        setState(prev => ({ ...prev, error, loading: false }));
        onError?.(error);
        return null;
      }

      setState(prev => ({ ...prev, loading: true, error: null }));

      try {
        const response = await api(finalUrl, config);
        const responseData = response.data;

        setState({
          data: responseData,
          loading: false,
          error: null,
        });

        onSuccess?.(responseData);
        return responseData;
      } catch (error) {
        const errorMessage = getErrorMessage(error as AxiosError);

        setState({
          data: null,
          loading: false,
          error: errorMessage,
        });

        onError?.(errorMessage);
        throw error;
      }
    },
    [url, isAuthenticated, onSuccess, onError]
  );

  const get = useCallback(
    (requestUrl?: string, config?: AxiosRequestConfig) =>
      execute(requestUrl, { ...config, method: 'GET' }),
    [execute]
  );

  const post = useCallback(
    (requestUrl?: string, data?: any, config?: AxiosRequestConfig) =>
      execute(requestUrl, { ...config, method: 'POST', data }),
    [execute]
  );

  const put = useCallback(
    (requestUrl?: string, data?: any, config?: AxiosRequestConfig) =>
      execute(requestUrl, { ...config, method: 'PUT', data }),
    [execute]
  );

  const patch = useCallback(
    (requestUrl?: string, data?: any, config?: AxiosRequestConfig) =>
      execute(requestUrl, { ...config, method: 'PATCH', data }),
    [execute]
  );

  const del = useCallback(
    (requestUrl?: string, config?: AxiosRequestConfig) =>
      execute(requestUrl, { ...config, method: 'DELETE' }),
    [execute]
  );

  const reset = useCallback(() => {
    setState({
      data: null,
      loading: false,
      error: null,
    });
  }, []);

  return {
    ...state,
    execute,
    get,
    post,
    put,
    patch,
    delete: del,
    reset,
  };
};

// Utility function to extract error messages
const getErrorMessage = (error: AxiosError): string => {
  if (error.response?.data) {
    const data = error.response.data as any;
    if (data.detail) return data.detail;
    if (data.message) return data.message;
    if (typeof data === 'string') return data;
  }

  if (error.message) return error.message;

  return 'An unexpected error occurred';
};

export default useApi;
