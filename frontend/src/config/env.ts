// Environment configuration
export const config = {
  API_BASE_URL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  API_TIMEOUT: parseInt(import.meta.env.VITE_API_TIMEOUT || '30000'),
  TOKEN_STORAGE_KEY: 'legal_docs_token',
  REFRESH_TOKEN_STORAGE_KEY: 'legal_docs_refresh_token',
  USER_STORAGE_KEY: 'legal_docs_user',
} as const;

export default config;
