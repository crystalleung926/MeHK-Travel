import { Link } from 'react-router-dom'

export function AboutPage() {
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="bg-white p-8 rounded-lg shadow-lg max-w-2xl w-full mx-4">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">About This App</h1>
        
        <div className="space-y-4 text-gray-700">
          <p>
            This is a demonstration application built with modern React and TypeScript technologies.
          </p>
          
          <h2 className="text-xl font-semibold text-gray-800 mt-6 mb-3">Features</h2>
          <ul className="list-disc list-inside space-y-2">
            <li><strong>React Router:</strong> Client-side routing and navigation</li>
            <li><strong>Zustand:</strong> Lightweight state management</li>
            <li><strong>TypeScript:</strong> Type-safe development</li>
            <li><strong>HTTP Service:</strong> Centralized API communication</li>
            <li><strong>Model System:</strong> Structured data models with validation</li>
            <li><strong>Tailwind CSS:</strong> Utility-first styling</li>
            <li><strong>Docker Support:</strong> Containerized deployment</li>
          </ul>

          <h2 className="text-xl font-semibold text-gray-800 mt-6 mb-3">Architecture</h2>
          <div className="bg-gray-50 p-4 rounded-lg">
            <pre className="text-sm text-gray-600">
{`frontend/
├── src/
│   ├── components/     # Reusable UI components
│   ├── pages/         # Page components
│   ├── stores/        # Zustand state stores
│   ├── services/      # HTTP and API services
│   ├── repositories/  # Data access layer
│   ├── models/        # TypeScript models
│   └── config/        # Configuration files`}
            </pre>
          </div>

          <h2 className="text-xl font-semibold text-gray-800 mt-6 mb-3">Backend Integration</h2>
          <p>
            The app connects to a Flask backend running on port 5001, demonstrating
            full-stack integration with proper error handling and loading states.
          </p>
        </div>

        <div className="mt-8 flex justify-center">
          <Link
            to="/"
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  )
}
