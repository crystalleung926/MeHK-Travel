import React, { useState } from 'react';
import { useChatStore } from '../../stores/chatStore';
import { locationDebugger } from '../../utils/locationDebug';

interface StartingLocationSelectorProps {
  destination: string;
  onLocationSelected?: (location: { lat: number; lng: number }, method: string) => void;
  onCustomLocationSubmitted?: (location: string, method: string) => void;
}

type TransportationMethod = 'driving' | 'walking' | 'transit' | 'any';

export const StartingLocationSelector: React.FC<StartingLocationSelectorProps> = ({
  destination,
  onLocationSelected,
  onCustomLocationSubmitted
}) => {
  const [customLocation, setCustomLocation] = useState('');
  const [isLoadingGPS, setIsLoadingGPS] = useState(false);
  const [isSubmittingCustom, setIsSubmittingCustom] = useState(false);
  const [transportationMethod, setTransportationMethod] = useState<TransportationMethod>('any');
  const [locationSubmitted, setLocationSubmitted] = useState(false);
  const [submissionMethod, setSubmissionMethod] = useState<'gps' | 'custom' | null>(null);
  
  const { sendMessage } = useChatStore();

  const transportationOptions = [
    { value: 'any', label: 'Any Method', icon: '🚗' },
    { value: 'driving', label: 'Car/Driving', icon: '🚗' },
    { value: 'walking', label: 'Walking', icon: '🚶' },
    { value: 'transit', label: 'Public Transport', icon: '🚇' }
  ];

  const handleGPSLocation = async () => {
    setIsLoadingGPS(true);
    // Disable form immediately to prevent multiple submissions
    setLocationSubmitted(true);
    setSubmissionMethod('gps');
    
    try {
      // Use the location debugger for more accurate location detection
      const locationResult = await locationDebugger.getAccurateLocation();
      
      const location = {
        lat: locationResult.lat,
        lng: locationResult.lng
      };
      
      // Send the location directly to the AI with coordinates and transportation method
      await sendMessage(`Use my current location: ${location.lat}, ${location.lng} (preferred method: ${transportationMethod})`);
      
      if (onLocationSelected) {
        onLocationSelected(location, transportationMethod);
      }
      
      // Auto-scroll to bottom to show the user's message
      setTimeout(() => {
        const chatContainer = document.querySelector('.chat-messages') || document.querySelector('[data-testid="chat-messages"]');
        if (chatContainer) {
          chatContainer.scrollTop = chatContainer.scrollHeight;
        }
      }, 100);
      
    } catch (error) {
      // Re-enable form on error
      setLocationSubmitted(false);
      setSubmissionMethod(null);
      await sendMessage(`I'm having trouble getting my GPS location. Please try again or specify a custom starting location.`);
    } finally {
      setIsLoadingGPS(false);
    }
  };

  const handleCustomLocationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customLocation.trim()) return;
    
    setIsSubmittingCustom(true);
    // Disable form immediately to prevent multiple submissions
    setLocationSubmitted(true);
    setSubmissionMethod('custom');
    
    try {
      // Send the custom location to the AI with transportation method
      await sendMessage(`Specify a different starting location: ${customLocation} (preferred method: ${transportationMethod})`);
      
      if (onCustomLocationSubmitted) {
        onCustomLocationSubmitted(customLocation, transportationMethod);
      }
      
      setCustomLocation(''); // Clear the input
      
      // Auto-scroll to bottom to show the user's message
      setTimeout(() => {
        const chatContainer = document.querySelector('.chat-messages') || document.querySelector('[data-testid="chat-messages"]');
        if (chatContainer) {
          chatContainer.scrollTop = chatContainer.scrollHeight;
        }
      }, 100);
    } catch (error) {
      // Re-enable form on error
      setLocationSubmitted(false);
      setSubmissionMethod(null);
    } finally {
      setIsSubmittingCustom(false);
    }
  };

  return (
    <div className={`mt-3 p-4 border rounded-lg ${
      locationSubmitted 
        ? 'bg-green-50 border-green-200' 
        : 'bg-blue-50 border-blue-200'
    }`}>
      <div className="mb-3">
        <h4 className={`text-sm font-medium mb-1 ${
          locationSubmitted ? 'text-green-900' : 'text-blue-900'
        }`}>
          {locationSubmitted 
            ? `✅ Got your location!` 
            : `Choose your starting location for route to ${destination}`
          }
        </h4>
        <p className={`text-xs ${
          locationSubmitted ? 'text-green-700' : 'text-blue-700'
        }`}>
          {locationSubmitted 
            ? `Location submitted successfully. The AI is now processing your route request.`
            : `You can use your current location or specify a different starting point`
          }
        </p>
      </div>
      
      <div className="space-y-3">
        {/* Transportation Method Selection */}
        <div className="mb-3">
          <label className={`block text-sm font-medium mb-2 ${
            locationSubmitted ? 'text-green-700' : 'text-blue-900'
          }`}>
            Preferred Transportation Method
          </label>
          <div className="grid grid-cols-2 gap-2">
            {transportationOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => !locationSubmitted && setTransportationMethod(option.value as TransportationMethod)}
                disabled={locationSubmitted}
                className={`flex items-center justify-center space-x-2 px-3 py-2 rounded-lg border transition-colors ${
                  locationSubmitted
                    ? 'bg-gray-100 border-gray-200 text-gray-500 cursor-not-allowed'
                    : transportationMethod === option.value
                    ? 'bg-blue-100 border-blue-300 text-blue-700'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span className="text-sm">{option.icon}</span>
                <span className="text-xs font-medium">{option.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* GPS Location Button */}
        <div className="flex items-center space-x-3">
          <button
            onClick={handleGPSLocation}
            disabled={isLoadingGPS || locationSubmitted}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
              locationSubmitted
                ? 'bg-gray-400 text-gray-600 cursor-not-allowed'
                : 'bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed'
            }`}
          >
            {isLoadingGPS ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Getting GPS...</span>
              </>
            ) : locationSubmitted && submissionMethod === 'gps' ? (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Location Sent!</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>Use My Current Location</span>
              </>
            )}
          </button>
          
          <div className={`text-xs ${
            locationSubmitted ? 'text-green-600' : 'text-gray-500'
          }`}>
            {locationSubmitted 
              ? 'Location submitted successfully!' 
              : isLoadingGPS 
                ? 'Getting GPS signal...' 
                : 'Tap to use GPS location'
            }
          </div>
        </div>
        
        {/* Custom Location Input */}
        <form onSubmit={handleCustomLocationSubmit} className="flex items-center space-x-2">
          <input
            type="text"
            value={customLocation}
            onChange={(e) => !locationSubmitted && setCustomLocation(e.target.value)}
            placeholder={locationSubmitted ? "Location already submitted" : "Enter starting location (e.g., Central MTR Station, Tsim Sha Tsui)"}
            className={`flex-1 px-3 py-2 border rounded-lg text-sm ${
              locationSubmitted
                ? 'border-gray-200 bg-gray-100 text-gray-500 cursor-not-allowed'
                : 'border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
            }`}
            disabled={isSubmittingCustom || locationSubmitted}
          />
          <button
            type="submit"
            disabled={!customLocation.trim() || isSubmittingCustom || locationSubmitted}
            className={`px-4 py-2 rounded-lg transition-colors ${
              locationSubmitted
                ? 'bg-gray-400 text-gray-600 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed'
            }`}
          >
            {isSubmittingCustom ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            ) : locationSubmitted && submissionMethod === 'custom' ? (
              'Submitted!'
            ) : (
              'Submit'
            )}
          </button>
        </form>
        
        {!locationSubmitted && (
          <div className="text-xs text-gray-500">
            Examples: "Central MTR Station", "Tsim Sha Tsui", "Wan Chai", "Causeway Bay"
          </div>
        )}
      </div>
    </div>
  );
};

export default StartingLocationSelector;
