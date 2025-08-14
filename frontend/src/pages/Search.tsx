import React, { useState } from 'react';
import { useQueries } from '../hooks/useQueries';
import { Search as SearchIcon, Send, Clock, FileText } from 'lucide-react';

const Search: React.FC = () => {
  const [query, setQuery] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { queries, submitQuery, loading, error } = useQueries();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsSubmitting(true);
    try {
      await submitQuery(query.trim());
      setQuery('');
    } catch (error) {
      console.error('Failed to submit query:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">AI Search</h1>
        <p className="mt-2 text-gray-600">
          Ask questions about your legal documents and get AI-powered answers
        </p>
      </div>

      {/* Search Form */}
      <div className="card mb-8">
        <form onSubmit={handleSubmit}>
          <div className="flex space-x-4">
            <div className="flex-1">
              <label htmlFor="query" className="sr-only">
                Search query
              </label>
              <div className="relative">
                <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  id="query"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ask a question about your documents..."
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
                  disabled={isSubmitting}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={!query.trim() || isSubmitting}
              className="btn btn-primary px-6"
            >
              {isSubmitting ? (
                <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Search
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Query History */}
      <div className="space-y-6">
        <h2 className="text-xl font-semibold text-gray-900">Recent Queries</h2>

        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="card animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-3"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-20 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-8">
            <p className="text-red-600">{error}</p>
          </div>
        ) : queries.length === 0 ? (
          <div className="text-center py-12">
            <SearchIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No queries yet</h3>
            <p className="mt-1 text-sm text-gray-500">
              Start by asking a question about your documents
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {queries.map((queryItem) => (
              <div key={queryItem.id} className="card">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-medium text-gray-900">
                    {queryItem.query_text}
                  </h3>
                  <div className="flex items-center text-sm text-gray-500">
                    <Clock className="h-4 w-4 mr-1" />
                    {new Date(queryItem.created_at).toLocaleDateString()}
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4 mb-4">
                  <h4 className="font-medium text-gray-900 mb-2">Answer:</h4>
                  <p className="text-gray-700 whitespace-pre-wrap">
                    {queryItem.response}
                  </p>
                </div>

                <div className="flex items-center justify-between text-sm text-gray-500">
                  <div className="flex items-center">
                    <span className="mr-4">
                      Confidence: {Math.round(queryItem.confidence_score * 100)}%
                    </span>
                    {queryItem.source_documents.length > 0 && (
                      <div className="flex items-center">
                        <FileText className="h-4 w-4 mr-1" />
                        {queryItem.source_documents.length} source document(s)
                      </div>
                    )}
                  </div>
                  <div className={`px-2 py-1 rounded-full text-xs ${
                    queryItem.confidence_score >= 0.8 
                      ? 'bg-green-100 text-green-800'
                      : queryItem.confidence_score >= 0.6
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {queryItem.confidence_score >= 0.8 ? 'High' :
                     queryItem.confidence_score >= 0.6 ? 'Medium' : 'Low'} Confidence
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Search;
