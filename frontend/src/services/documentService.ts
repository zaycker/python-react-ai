import api from './api';
import { Document, DocumentMetadata, PaginatedResponse, ApiResponse } from '../types';

export class DocumentService {
  // Upload document
  static async uploadDocument(file: File, onProgress?: (progress: number) => void): Promise<Document> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post<ApiResponse<Document>>('/documents/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(progress);
        }
      },
    });

    return response.data.data;
  }

  // Get all documents
  static async getDocuments(page = 1, size = 10): Promise<PaginatedResponse<Document>> {
    const response = await api.get<PaginatedResponse<Document>>('/documents', {
      params: { page, size },
    });
    return response.data;
  }

  // Get single document
  static async getDocument(id: string): Promise<Document> {
    const response = await api.get<ApiResponse<Document>>(`/documents/${id}`);
    return response.data.data;
  }

  // Delete document
  static async deleteDocument(id: string): Promise<void> {
    await api.delete(`/documents/${id}`);
  }

  // Get document metadata
  static async getDocumentMetadata(documentId: string): Promise<DocumentMetadata> {
    const response = await api.get<ApiResponse<DocumentMetadata>>(`/documents/${documentId}/metadata`);
    return response.data.data;
  }

  // Download document
  static async downloadDocument(id: string): Promise<Blob> {
    const response = await api.get(`/documents/${id}/download`, {
      responseType: 'blob',
    });
    return response.data;
  }

  // Get processing status
  static async getProcessingStatus(id: string): Promise<{ status: string; progress?: number }> {
    const response = await api.get<ApiResponse<{ status: string; progress?: number }>>(`/documents/${id}/status`);
    return response.data.data;
  }
}

export default DocumentService;
