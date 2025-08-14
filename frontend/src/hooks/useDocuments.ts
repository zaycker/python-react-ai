import { useState, useEffect } from 'react';
import { Document, PaginatedResponse } from '../types';
import DocumentService from '../services/documentService';
import { useAuth } from './useAuth';

export const useDocuments = (page = 1, size = 10) => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isAuthenticated } = useAuth();

  const fetchDocuments = async () => {
    if (!isAuthenticated) {
      setError('Authentication required');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await DocumentService.getDocuments(page, size);
      setDocuments(response.items);
      setTotalPages(response.pages);
      setTotalItems(response.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [page, size, isAuthenticated]);

  const refresh = () => {
    fetchDocuments();
  };

  return {
    documents,
    totalPages,
    totalItems,
    loading,
    error,
    refresh,
  };
};
