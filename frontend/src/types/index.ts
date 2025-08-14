// Document types
export interface Document {
  id: string;
  filename: string;
  file_path: string;
  file_size: number;
  upload_timestamp: string;
  processed: boolean;
  processing_status: 'pending' | 'processing' | 'completed' | 'failed';
}

export interface DocumentMetadata {
  id: string;
  document_id: string;
  document_type: string;
  parties: string[];
  key_dates: string[];
  key_terms: string[];
  summary: string;
  confidence_score: number;
  extracted_at: string;
}

export interface Query {
  id: string;
  query_text: string;
  response: string;
  confidence_score: number;
  source_documents: string[];
  created_at: string;
}

// Authentication types
export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
  is_superuser: boolean;
  created_at: string;
  updated_at: string;
}

export interface LoginRequest {
  username: string; // In FastAPI OAuth2, username field is used for email
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

export interface RefreshTokenRequest {
  refresh_token: string;
}

// API Response types
export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

// Upload types
export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export interface FileUpload {
  file: File;
  progress: UploadProgress;
  status: 'pending' | 'uploading' | 'completed' | 'error';
  error?: string;
}

// Form types
export interface DocumentUploadForm {
  files: FileList | null;
}

export interface QueryForm {
  query: string;
}

// UI State types
export interface LoadingState {
  isLoading: boolean;
  message?: string;
}

export interface ErrorState {
  hasError: boolean;
  message?: string;
}

// Auth Store State
export interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

// Auth Actions
export interface AuthActions {
  login: (credentials: LoginRequest) => Promise<void>;
  register: (userData: RegisterRequest) => Promise<void>;
  logout: () => void;
  refreshAuth: () => Promise<void>;
  clearError: () => void;
  setLoading: (loading: boolean) => void;
  getCurrentUser: () => Promise<void>;
}
