import { useState, useEffect } from 'react';
import { Query, PaginatedResponse } from '../types';
import QueryService from '../services/queryService';
import { useAuth } from './useAuth';

export const useQueries = (page = 1, size = 10) => {
  const [queries, setQueries] = useState<Query[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isAuthenticated } = useAuth();

  const fetchQueries = async () => {
    if (!isAuthenticated) {
      setError('Authentication required');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await QueryService.getQueries(page, size);
      setQueries(response.items);
      setTotalPages(response.pages);
      setTotalItems(response.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch queries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueries();
  }, [page, size, isAuthenticated]);

  const submitQuery = async (queryText: string, documentIds?: string[]) => {
    if (!isAuthenticated) {
      throw new Error('Authentication required');
    }

    try {
      const newQuery = await QueryService.submitQuery(queryText, documentIds);
      setQueries(prev => [newQuery, ...prev]);
      return newQuery;
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Failed to submit query');
    }
  };

  const refresh = () => {
    fetchQueries();
  };

  return {
    queries,
    totalPages,
    totalItems,
    loading,
    error,
    submitQuery,
    refresh,
  };
};
