import React, { useState } from 'react';
import { MapPin, Clock, DollarSign, Bus, Train, Car, Users, ChevronDown, ChevronUp } from 'lucide-react';

export interface TransportationOption {
  method: string;
  description: string;
  duration?: string;
  cost?: string;
  frequency?: string;
  accessibility?: string;
}

export interface TransportationInfo {
  location: string;
  destination: string;
  options: TransportationOption[];
  general_tips?: string;
  parking_info?: string;
  accessibility_notes?: string;
}

interface TransportationInfoProps {
  directions: string;
  className?: string;
}

const TransportationInfo: React.FC<TransportationInfoProps> = ({ directions, className = "" }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // Parse the directions string to extract transportation information
  const parseTransportationInfo = (directions: string): TransportationOption[] => {
    const options: TransportationOption[] = [];
    const lines = directions.split('\n').filter(line => line.trim());

    let currentOption: Partial<TransportationOption> = {};

    for (const line of lines) {
      const trimmedLine = line.trim();
      
      if (trimmedLine.includes(':') && !trimmedLine.startsWith('  ')) {
        // This is a new transportation method
        if (currentOption.method) {
          options.push(currentOption as TransportationOption);
        }
        
        const [method, description] = trimmedLine.split(':', 2);
        currentOption = {
          method: method.trim(),
          description: description.trim()
        };
      } else if (trimmedLine.startsWith('  ') && currentOption.method) {
        // This is additional info for the current option
        if (trimmedLine.includes('Duration:')) {
          currentOption.duration = trimmedLine.replace('Duration:', '').trim();
        } else if (trimmedLine.includes('Cost:')) {
          currentOption.cost = trimmedLine.replace('Cost:', '').trim();
        } else if (trimmedLine.includes('Frequency:')) {
          currentOption.frequency = trimmedLine.replace('Frequency:', '').trim();
        } else if (trimmedLine.includes('Accessibility:')) {
          currentOption.accessibility = trimmedLine.replace('Accessibility:', '').trim();
        }
      }
    }

    // Add the last option
    if (currentOption.method) {
      options.push(currentOption as TransportationOption);
    }

    return options;
  };

  const getMethodIcon = (method: string) => {
    const methodLower = method.toLowerCase();
    if (methodLower.includes('mtr') || methodLower.includes('train')) {
      return <Train className="w-4 h-4 text-blue-500" />;
    } else if (methodLower.includes('bus')) {
      return <Bus className="w-4 h-4 text-green-500" />;
    } else if (methodLower.includes('taxi') || methodLower.includes('uber') || methodLower.includes('car')) {
      return <Car className="w-4 h-4 text-yellow-500" />;
    } else if (methodLower.includes('minibus')) {
      return <Users className="w-4 h-4 text-purple-500" />;
    } else {
      return <MapPin className="w-4 h-4 text-gray-500" />;
    }
  };

  const getMethodColor = (method: string) => {
    const methodLower = method.toLowerCase();
    if (methodLower.includes('mtr') || methodLower.includes('train')) {
      return 'text-blue-600';
    } else if (methodLower.includes('bus')) {
      return 'text-green-600';
    } else if (methodLower.includes('taxi') || methodLower.includes('uber') || methodLower.includes('car')) {
      return 'text-yellow-600';
    } else if (methodLower.includes('minibus')) {
      return 'text-purple-600';
    } else {
      return 'text-gray-600';
    }
  };

  const transportationOptions = parseTransportationInfo(directions);

  if (transportationOptions.length === 0) {
    return (
      <div className={`text-sm text-gray-600 ${className}`}>
        <p className="font-medium text-gray-700 mb-1">Directions:</p>
        <p className="text-gray-600">{directions}</p>
      </div>
    );
  }

  return (
    <div className={`text-sm text-gray-600 ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <p className="font-medium text-gray-700">Transportation Options</p>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center space-x-1 text-gray-500 hover:text-gray-700 transition-colors"
        >
          <span className="text-xs">{isExpanded ? 'Show Less' : 'Show All'}</span>
          {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      </div>

      <div className="space-y-3">
        {transportationOptions.slice(0, isExpanded ? transportationOptions.length : 2).map((option, index) => (
          <div key={index} className="border border-gray-200 rounded-lg p-3 bg-gray-50">
            <div className="flex items-start space-x-2 mb-2">
              {getMethodIcon(option.method)}
              <div className="flex-1">
                <h4 className={`font-medium ${getMethodColor(option.method)}`}>
                  {option.method}
                </h4>
                <p className="text-gray-600 text-sm">{option.description}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
              {option.duration && (
                <div className="flex items-center space-x-1">
                  <Clock className="w-3 h-3" />
                  <span>{option.duration}</span>
                </div>
              )}
              {option.cost && (
                <div className="flex items-center space-x-1">
                  <DollarSign className="w-3 h-3" />
                  <span>{option.cost}</span>
                </div>
              )}
              {option.frequency && (
                <div className="flex items-center space-x-1">
                  <Bus className="w-3 h-3" />
                  <span>{option.frequency}</span>
                </div>
              )}
              {option.accessibility && (
                <div className="flex items-center space-x-1">
                  <Users className="w-3 h-3" />
                  <span>{option.accessibility}</span>
                </div>
              )}
            </div>
          </div>
        ))}

        {transportationOptions.length > 2 && !isExpanded && (
          <p className="text-xs text-gray-500 text-center">
            +{transportationOptions.length - 2} more options
          </p>
        )}
      </div>

      {/* General Tips */}
      {directions.includes('General Tips:') && (
        <div className="mt-3 p-2 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-xs text-blue-700">
            <strong>Tips:</strong> {directions.split('General Tips:')[1]?.split('\n')[0]?.trim()}
          </p>
        </div>
      )}
    </div>
  );
};

export default TransportationInfo;

