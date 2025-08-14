export type DocumentDetail = {
  id: number
  filename: string
  content_type: string
  size_bytes: number
  status: string
  created_at: string
  processed_at?: string | null
  content?: DocumentContent | null
  metadata?: DocumentMetadata | null
  text_preview?: string | null
}

export type DocumentContent = {
  text: string
  page_count?: number | null
  word_count?: number | null
}

export type DocumentMetadata = {
  title?: string | null
  author?: string | null
  subject?: string | null
  keywords?: string | null
  document_type?: string | null
  jurisdiction?: string | null
  language?: string | null
  confidence_score?: number | null
  extracted_entities?: Record<string, any> | null
  created_at: string
}

export type Query = {
  id: number
  document_id: number
  question: string
  answer: string
  model: string
  confidence?: number | null
  processing_time_ms?: number | null
  created_at: string
}

export type AnalysisResponse = {
  query_id: number
  document_id: number
  question: string
  answer: string
  model: string
  confidence?: number | null
  processing_time_ms?: number | null
}

export type DocumentProcessingStatus = {
  document_id: number
  status: string
  message?: string | null
  progress?: number | null
}

export type SystemStats = {
  total_documents: number
  completed_documents: number
  processing_documents: number
  total_queries: number
  document_types: Record<string, number>
  storage_settings: {
    max_file_size_mb: number
    allowed_extensions: string[]
    background_processing: boolean
  }
}
