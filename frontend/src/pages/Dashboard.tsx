import React from 'react';
import { useDocuments } from '../hooks/useDocuments';
import { useQueries } from '../hooks/useQueries';
import { FileText, Search, Upload, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';

const Dashboard: React.FC = () => {
  const { documents, loading: documentsLoading } = useDocuments(1, 5);
  const { queries, loading: queriesLoading } = useQueries(1, 5);

  const stats = [
    {
      name: 'Total Documents',
      value: documents.length,
      icon: FileText,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      name: 'Recent Queries',
      value: queries.length,
      icon: Search,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      name: 'Processed',
      value: documents.filter(d => d.processed).length,
      icon: TrendingUp,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-2 text-gray-600">Overview of your legal document processing system</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.name} className="card">
              <div className="flex items-center">
                <div className={`flex-shrink-0 p-3 rounded-md ${stat.bgColor}`}>
                  <Icon className={`h-6 w-6 ${stat.color}`} />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">{stat.name}</dt>
                    <dd className="text-lg font-medium text-gray-900">{stat.value}</dd>
                  </dl>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Documents */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-gray-900">Recent Documents</h2>
            <Link to="/documents" className="text-sm text-primary-600 hover:text-primary-500">
              View all
            </Link>
          </div>
          {documentsLoading ? (
            <div className="animate-pulse space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-4 bg-gray-200 rounded"></div>
              ))}
            </div>
          ) : documents.length > 0 ? (
            <div className="space-y-3">
              {documents.slice(0, 5).map((doc) => (
                <div key={doc.id} className="flex items-center justify-between py-2">
                  <div className="flex items-center">
                    <FileText className="h-4 w-4 text-gray-400 mr-3" />
                    <div>
                      <p className="text-sm font-medium text-gray-900 truncate max-w-xs">
                        {doc.filename}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(doc.upload_timestamp).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    doc.processed 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {doc.processing_status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-4">
              <FileText className="mx-auto h-12 w-12 text-gray-400" />
              <p className="mt-2 text-sm text-gray-500">No documents uploaded yet</p>
              <Link to="/upload" className="btn btn-primary mt-3">
                <Upload className="h-4 w-4 mr-2" />
                Upload Document
              </Link>
            </div>
          )}
        </div>

        {/* Recent Queries */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-gray-900">Recent Queries</h2>
            <Link to="/search" className="text-sm text-primary-600 hover:text-primary-500">
              View all
            </Link>
          </div>
          {queriesLoading ? (
            <div className="animate-pulse space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-4 bg-gray-200 rounded"></div>
              ))}
            </div>
          ) : queries.length > 0 ? (
            <div className="space-y-3">
              {queries.slice(0, 5).map((query) => (
                <div key={query.id} className="py-2">
                  <p className="text-sm font-medium text-gray-900 mb-1">
                    {query.query_text}
                  </p>
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-gray-500">
                      {new Date(query.created_at).toLocaleDateString()}
                    </p>
                    <span className="text-xs text-gray-500">
                      {Math.round(query.confidence_score * 100)}% confidence
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-4">
              <Search className="mx-auto h-12 w-12 text-gray-400" />
              <p className="mt-2 text-sm text-gray-500">No queries made yet</p>
              <Link to="/search" className="btn btn-primary mt-3">
                <Search className="h-4 w-4 mr-2" />
                Start Searching
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
