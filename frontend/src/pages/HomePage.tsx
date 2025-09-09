import { useClickStore } from '../stores/clickStore'

export function HomePage() {
  const { 
    clickedIndex, 
    isLoading, 
    message, 
    error, 
    handleClick, 
    clearMessage, 
  } = useClickStore()

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="bg-white p-8 rounded-lg shadow-lg text-center max-w-md w-full mx-4">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">Welcome to Place App</h1>
        
        <button
          onClick={handleClick}
          disabled={isLoading}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold py-3 px-6 rounded-lg transition-colors w-full mb-4"
        >
          {isLoading ? 'Loading...' : 'Click Me (with API)'}
        </button>

        <div className="flex gap-2 mb-6">
          <button
            onClick={clearMessage}
            className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg transition-colors flex-1"
          >
            Clear Message
          </button>
        </div>
        
        <div className="mb-6">
          <p className="text-gray-600">
            Clicked <span className="font-bold text-blue-600 text-xl">{clickedIndex}</span> times
          </p>
        </div>

        
        {message && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <h3 className="text-sm font-medium text-green-800 mb-2">Backend Message:</h3>
            <p className="text-green-700 font-medium">{message}</p>
          </div>
        )}

        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <div className="mt-6 text-sm text-gray-500">
          <p>This app demonstrates:</p>
          <ul className="list-disc list-inside mt-2 space-y-1">
            <li>Zustand state management</li>
            <li>HTTP service integration</li>
            <li>TypeScript models</li>
            <li>React Router navigation</li>
          </ul>
        </div>
      </div>
    </div>
  )
}