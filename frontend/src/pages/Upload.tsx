import React from 'react';
import FileUpload from '../components/FileUpload';
import { Upload as UploadIcon, FileText, Clock } from 'lucide-react';

const Upload: React.FC = () => {
  const handleUploadComplete = () => {
    // Refresh documents or navigate to documents page
    console.log('Upload completed');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Upload Documents</h1>
        <p className="mt-2 text-gray-600">
          Upload legal documents for AI-powered processing and analysis
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Section */}
        <div className="lg:col-span-2">
          <div className="card">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Select Documents
            </h2>
            <FileUpload onUploadComplete={handleUploadComplete} />
          </div>
        </div>

        {/* Information Panel */}
        <div className="space-y-6">
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              <FileText className="h-5 w-5 inline mr-2" />
              Supported Formats
            </h3>
            <ul className="space-y-2 text-sm text-gray-600">
              <li className="flex items-center">
                <span className="w-2 h-2 bg-green-400 rounded-full mr-3"></span>
                PDF documents (.pdf)
              </li>
              <li className="flex items-center">
                <span className="w-2 h-2 bg-green-400 rounded-full mr-3"></span>
                Word documents (.docx)
              </li>
            </ul>
          </div>

          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              <Clock className="h-5 w-5 inline mr-2" />
              Processing Info
            </h3>
            <div className="space-y-3 text-sm text-gray-600">
              <div>
                <h4 className="font-medium text-gray-900">Text Extraction</h4>
                <p>Extracts and processes document content</p>
              </div>
              <div>
                <h4 className="font-medium text-gray-900">Metadata Analysis</h4>
                <p>Identifies parties, dates, and key terms</p>
              </div>
              <div>
                <h4 className="font-medium text-gray-900">AI Processing</h4>
                <p>Generates summaries and classifications</p>
              </div>
            </div>
          </div>

          <div className="card bg-blue-50 border-blue-200">
            <h3 className="text-lg font-medium text-blue-900 mb-2">
              Processing Time
            </h3>
            <p className="text-sm text-blue-800">
              Documents typically take 1-3 minutes to process depending on size and complexity.
              You'll be notified when processing is complete.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Upload;
