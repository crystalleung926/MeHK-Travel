import React from 'react';
import { Navigation, Clock, MapPin, ExternalLink, Car, Footprints, Train } from 'lucide-react';
import { useRouterMapStore } from '../../stores/routerMapStore';

interface RouteCard {
  id: string;
  name?: string;
  description?: string;
  totalTravelTimeMinutes?: number;
  total_distance?: number;
  type?: string;
  transportation_mode?: string;
  estimatedArrivalTime?: string;
  navigationUrl?: string;
  mapData?: any;
  waypoints?: any[];
  steps?: any[];
}

interface RouteCardsProps {
  routes: RouteCard[];
  className?: string;
}

const RouteCards: React.FC<RouteCardsProps> = ({ routes, className = '' }) => {
  const { calculateRoute } = useRouterMapStore();

  if (!routes || routes.length === 0) {
    return null;
  }

  const getTransportIcon = (type?: string) => {
    switch (type?.toLowerCase()) {
      case 'driving':
      case 'drive':
        return <Car className="w-4 h-4" />;
      case 'walking':
      case 'walk':
        return <Footprints className="w-4 h-4" />;
      case 'transit':
      case 'public_transport':
        return <Train className="w-4 h-4" />;
      default:
        return <Navigation className="w-4 h-4" />;
    }
  };

  const getTransportColor = (type?: string) => {
    switch (type?.toLowerCase()) {
      case 'driving':
      case 'drive':
        return 'text-blue-600 bg-blue-50';
      case 'walking':
      case 'walk':
        return 'text-green-600 bg-green-50';
      case 'transit':
      case 'public_transport':
        return 'text-purple-600 bg-purple-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const handleNavigate = async (route: RouteCard) => {
    if (route.mapData?.waypoints && route.mapData.waypoints.length >= 2) {
      try {
        await calculateRoute(route.mapData.waypoints);
        console.log('🗺️ Route calculated for:', route.name);
      } catch (error) {
        console.error('🗺️ Error calculating route:', error);
      }
    } else if (route.waypoints && route.waypoints.length >= 2) {
      try {
        await calculateRoute(route.waypoints);
        console.log('🗺️ Route calculated for:', route.name);
      } catch (error) {
        console.error('🗺️ Error calculating route:', error);
      }
    }
  };

  const handleOpenNavigation = (route: RouteCard) => {
    if (route.navigationUrl) {
      window.open(route.navigationUrl, '_blank');
    }
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="text-xs font-medium text-gray-500 mb-2">Route Options</div>
      {routes.map((route, idx) => (
        <div
          key={route.id || idx}
          className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm hover:shadow-md transition-shadow"
        >
          {/* Header */}
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className={`p-2 rounded-lg ${getTransportColor(route.type)}`}>
                {getTransportIcon(route.type)}
              </div>
              <div>
                <h3 className="font-medium text-gray-900 text-sm">
                  {route.name || `${route.type || 'Route'} to Destination`}
                </h3>
                <p className="text-xs text-gray-500">
                  {route.description || `${route.type || 'Route'} route`}
                </p>
              </div>
            </div>
          </div>

          {/* Route Details */}
          <div className="space-y-2 mb-4">
            {route.totalTravelTimeMinutes && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock className="w-4 h-4" />
                <span>{route.totalTravelTimeMinutes} minutes</span>
              </div>
            )}
            
            {route.total_distance && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <MapPin className="w-4 h-4" />
                <span>{route.total_distance.toFixed(1)} km</span>
              </div>
            )}
            
            {route.estimatedArrivalTime && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock className="w-4 h-4" />
                <span>Arrive by {route.estimatedArrivalTime}</span>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <button
              onClick={() => handleNavigate(route)}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-gradient-to-r from-pink-500 to-purple-500 text-white text-sm font-medium rounded-lg hover:from-pink-600 hover:to-purple-600 transition-all duration-200"
            >
              <Navigation className="w-4 h-4" />
              Show on Map
            </button>
            
            {route.navigationUrl && (
              <button
                onClick={() => handleOpenNavigation(route)}
                className="flex items-center justify-center gap-2 px-3 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                Navigate
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default RouteCards;
