import React, { useState } from 'react';
import { 
  Bus, 
  Car, 
  Footprints, 
  Train,
  Navigation,
  MapPin,
  Calendar,
  Plus,
  Loader2,
  Check
} from 'lucide-react';
import { useI18n } from '../../hooks/useI18n';
import RouteRecommendationCard from './RouteRecommendationCard';
import { useRouteEventStore } from '../../stores/routeEventStore';
import type { RouteRecommendation } from '../../types/routeRecommendation';

interface GroupedRouteDisplayProps {
  routes: RouteRecommendation[];
  onShowOnMap?: (recommendation: RouteRecommendation) => void;
  onAddToEvent?: (recommendation: RouteRecommendation) => void;
  autoShowFirst?: boolean;
}

const GroupedRouteDisplay: React.FC<GroupedRouteDisplayProps> = ({
  routes,
  onShowOnMap,
  onAddToEvent,
  autoShowFirst = true
}) => {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<string>('');
  
  // Get route event store
  const { createEventFromRoute, isCreatingEvent, lastCreatedEvent } = useRouteEventStore();

  // Handle creating event from route using the store
  const handleCreateEventFromRoute = async (route: RouteRecommendation) => {
    console.log('🚀 GroupedRouteDisplay: handleCreateEventFromRoute called with route:', route);
    console.log('🚀 GroupedRouteDisplay: isCreatingEvent:', isCreatingEvent);
    
    try {
      await createEventFromRoute(route);
      console.log('✅ GroupedRouteDisplay: createEventFromRoute completed successfully');
      
      // If there's an onAddToEvent callback, call it with the route
      if (onAddToEvent) {
        console.log('📞 GroupedRouteDisplay: Calling onAddToEvent callback');
        onAddToEvent(route);
      }
    } catch (error) {
      console.error('❌ GroupedRouteDisplay: Error creating event from route:', error);
    }
  };

  // Group routes by transportation method
  const normalizeRouteType = (type?: string): string => {
    if (!type) return 'general';
    
    const lowerType = type.toLowerCase();
    
    // Use contains approach for more flexible matching
    if (lowerType.includes('driv') || lowerType === 'drive' || lowerType === 'car') {
      return 'driving';
    }
    if (lowerType.includes('walk') || lowerType === 'walk' || lowerType.includes('foot')) {
      return 'walking';
    }
    if (lowerType.includes('transit') || lowerType.includes('public') || lowerType.includes('bus') || lowerType.includes('train')) {
      return 'transit';
    }
    
    // Return the original type if no match found
    return lowerType;
  };

  const groupedRoutes = routes.reduce((acc, route) => {
    const method = normalizeRouteType(route.type);
    if (!acc[method]) {
      acc[method] = [];
    }
    acc[method].push(route);
    return acc;
  }, {} as Record<string, RouteRecommendation[]>);

  // Get available methods and set default active tab
  const availableMethods = Object.keys(groupedRoutes);
  if (availableMethods.length > 0 && !activeTab) {
    setActiveTab(availableMethods[0]);
  }

  // Auto show first route on active tab
  React.useEffect(() => {
    if (!autoShowFirst) return;
    if (!activeTab) return;
    const first = groupedRoutes[activeTab]?.[0];
    if (first && onShowOnMap) {
      onShowOnMap(first);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const getMethodIcon = (method: string) => {
    switch (method) {
      case 'transit':
        return <Bus size={16} className="text-blue-600" />;
      case 'driving':
        return <Car size={16} className="text-green-600" />;
      case 'walking':
        return <Footprints size={16} className="text-orange-600" />;
      default:
        return <Navigation size={16} className="text-gray-600" />;
    }
  };

  const getMethodLabel = (method: string) => {
    switch (method) {
      case 'transit':
        return t('chat.routes.methods.transit');
      case 'driving':
        return t('chat.routes.methods.driving');
      case 'walking':
        return t('chat.routes.methods.walking');
      default:
        return t('chat.routes.methods.general');
    }
  };

  const getMethodColor = (method: string) => {
    switch (method) {
      case 'transit':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'driving':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'walking':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  if (availableMethods.length === 0) {
    return null;
  }

  // If only one method, show without tabs
  if (availableMethods.length === 1) {
    const method = availableMethods[0];
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            {getMethodIcon(method)}
            <h4 className="text-sm font-medium text-gray-800">
              {getMethodLabel(method)} ({groupedRoutes[method].length})
            </h4>
          </div>
          {/* Add Event Button for single method */}
          {groupedRoutes[method].length > 0 && (
            <button
              onClick={() => handleCreateEventFromRoute(groupedRoutes[method][0])}
              disabled={isCreatingEvent}
              className={`flex items-center space-x-1 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors border ${
                isCreatingEvent
                  ? 'text-gray-400 bg-gray-50 border-gray-200 cursor-not-allowed'
                  : 'text-blue-600 hover:text-blue-800 hover:bg-blue-50 border-blue-200'
              }`}
              title={isCreatingEvent ? 'Creating event...' : t('chat.routes.createEventTooltip')}
            >
              {isCreatingEvent ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <Calendar size={14} />
                  <span>{t('chat.routes.creatingEvent')}</span>
                </>
              ) : lastCreatedEvent ? (
                <>
                  <Check size={14} />
                  <Calendar size={14} />
                  <span>{t('chat.routes.eventCreated')}</span>
                </>
              ) : (
                <>
                  <Plus size={14} />
                  <Calendar size={14} />
                  <span>{t('chat.routes.addEvent')}</span>
                </>
              )}
            </button>
          )}
        </div>
        <div className="space-y-3">
          {groupedRoutes[method].map((route, index) => (
            <RouteRecommendationCard
              key={route.id || index}
              recommendation={route}
              onShowOnMap={onShowOnMap}
              onAddToEvent={handleCreateEventFromRoute}
            />
          ))}
        </div>
      </div>
    );
  }

  // Multiple methods - show with tabs
  return (
    <div className="space-y-4">
      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
        {availableMethods.map((method) => (
          <button
            key={method}
            onClick={() => setActiveTab(method)}
            className={`flex-1 flex items-center justify-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === method
                ? `${getMethodColor(method)} shadow-sm`
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-200'
            }`}
          >
            {getMethodIcon(method)}
            <span>{getMethodLabel(method)}</span>
            <span className="text-xs opacity-75">({groupedRoutes[method].length})</span>
          </button>
        ))}
      </div>

      {/* Add Event Button for active tab */}
      {activeTab && groupedRoutes[activeTab] && groupedRoutes[activeTab].length > 0 && (
        <div className="flex justify-center">
          <button
            onClick={() => handleCreateEventFromRoute(groupedRoutes[activeTab][0])}
            disabled={isCreatingEvent}
            className={`flex items-center space-x-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors border ${
              isCreatingEvent
                ? 'text-gray-400 bg-gray-50 border-gray-200 cursor-not-allowed'
                : 'text-blue-600 hover:text-blue-800 hover:bg-blue-50 border-blue-200'
            }`}
            title={isCreatingEvent ? 'Creating event...' : t('chat.routes.createEventFromRouteTooltip')}
          >
            {isCreatingEvent ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <Calendar size={16} />
                <span>{t('chat.routes.creatingEventProgress')}</span>
              </>
            ) : lastCreatedEvent ? (
              <>
                <Check size={16} />
                <Calendar size={16} />
                <span>{t('chat.routes.eventCreatedFrom', { method: getMethodLabel(activeTab) })}</span>
              </>
            ) : (
              <>
                <Plus size={16} />
                <Calendar size={16} />
                <span>{t('chat.routes.addEventFromRoute', { method: getMethodLabel(activeTab) })}</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Tab Content */}
      <div className="space-y-3">
        {activeTab && groupedRoutes[activeTab]?.map((route, index) => (
          <RouteRecommendationCard
            key={route.id || index}
            recommendation={route}
            onShowOnMap={onShowOnMap}
            onAddToEvent={handleCreateEventFromRoute}
          />
        ))}
      </div>
    </div>
  );
};

export default GroupedRouteDisplay;
