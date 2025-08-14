import { useState, useCallback } from 'react';
import { FileUpload, UploadProgress } from '../types';
import DocumentService from '../services/documentService';
import { useAuth } from './useAuth';

export const useFileUpload = () => {
  const [uploads, setUploads] = useState<FileUpload[]>([]);
  const { isAuthenticated } = useAuth();

  const uploadFile = useCallback(async (file: File): Promise<void> => {
    if (!isAuthenticated) {
      throw new Error('Authentication required');
    }

    const uploadId = Date.now().toString();

    const newUpload: FileUpload = {
      file,
      progress: { loaded: 0, total: file.size, percentage: 0 },
      status: 'pending',
    };

    setUploads(prev => [...prev, newUpload]);

    try {
      setUploads(prev =>
        prev.map(upload =>
          upload.file === file
            ? { ...upload, status: 'uploading' }
            : upload
        )
      );

      await DocumentService.uploadDocument(file, (percentage) => {
        setUploads(prev =>
          prev.map(upload =>
            upload.file === file
              ? {
                  ...upload,
                  progress: {
                    ...upload.progress,
                    percentage,
                    loaded: (percentage / 100) * file.size,
                  }
                }
              : upload
          )
        );
      });

      setUploads(prev =>
        prev.map(upload =>
          upload.file === file
            ? { ...upload, status: 'completed' }
            : upload
        )
      );
    } catch (error) {
      setUploads(prev =>
        prev.map(upload =>
          upload.file === file
            ? {
                ...upload,
                status: 'error',
                error: error instanceof Error ? error.message : 'Upload failed'
              }
            : upload
        )
      );
    }
  }, [isAuthenticated]);

  const uploadMultipleFiles = useCallback(async (files: FileList | File[]): Promise<void> => {
    if (!isAuthenticated) {
      throw new Error('Authentication required');
    }

    const fileArray = Array.from(files);
    await Promise.all(fileArray.map(file => uploadFile(file)));
  }, [uploadFile, isAuthenticated]);

  const clearUploads = useCallback(() => {
    setUploads([]);
  }, []);

  const removeUpload = useCallback((file: File) => {
    setUploads(prev => prev.filter(upload => upload.file !== file));
  }, []);

  return {
    uploads,
    uploadFile,
    uploadMultipleFiles,
    clearUploads,
    removeUpload,
  };
};
