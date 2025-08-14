import api from './api';
import { Query, ApiResponse, PaginatedResponse } from '../types';

export class QueryService {
  // Submit a query
  static async submitQuery(queryText: string, documentIds?: string[]): Promise<Query> {
    const response = await api.post<ApiResponse<Query>>('/queries', {
      query_text: queryText,
      document_ids: documentIds,
    });
    return response.data.data;
  }

  // Get query history
  static async getQueries(page = 1, size = 10): Promise<PaginatedResponse<Query>> {
    const response = await api.get<PaginatedResponse<Query>>('/queries', {
      params: { page, size },
    });
    return response.data;
  }

  // Get single query
  static async getQuery(id: string): Promise<Query> {
    const response = await api.get<ApiResponse<Query>>(`/queries/${id}`);
    return response.data.data;
  }

  // Delete query
  static async deleteQuery(id: string): Promise<void> {
    await api.delete(`/queries/${id}`);
  }
}

export default QueryService;
