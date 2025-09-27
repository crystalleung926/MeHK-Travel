import React, { useState } from 'react';
import { 
  Clock, 
  MapPin, 
  Navigation, 
  ChevronDown, 
  ChevronUp,
  Bus,
  Car,
  Footprints,
  Train,
  ArrowRight,
  Calendar
} from 'lucide-react';
import { useI18n } from '../../hooks/useI18n';
import type { RouteRecommendation, RouteStep } from '../../types/routeRecommendation';

interface RouteRecommendationCardProps {
  recommendation: RouteRecommendation;
  onViewDetails?: (recommendation: RouteRecommendation) => void;
  onShowOnMap?: (recommendation: RouteRecommendation) => void;
  onAddToEvent?: (recommendation: RouteRecommendation) => void;
}

const RouteRecommendationCard: React.FC<RouteRecommendationCardProps> = ({
  recommendation,
  onShowOnMap,
  onAddToEvent
}) => {
  const { t } = useI18n();
  const [expandedSteps, setExpandedSteps] = useState<Set<string>>(new Set());
  const [isExpanded, setIsExpanded] = useState(false);

  const toggleStepExpansion = (stepId: string) => {
    const newExpanded = new Set(expandedSteps);
    if (newExpanded.has(stepId)) {
      newExpanded.delete(stepId);
    } else {
      newExpanded.add(stepId);
    }
    setExpandedSteps(newExpanded);
  };

  const getTransportIcon = (type: string) => {
    const t = type === 'drive' ? 'driving' : type;
    switch (type) {
      case 'walk':
        return <Footprints size={16} className="text-green-600" />;
      case 'bus':
        return <Bus size={16} className="text-blue-600" />;
      case 'train':
        return <Train size={16} className="text-purple-600" />;
      case 'taxi':
        return <Car size={16} className="text-yellow-600" />;
      case 'driving':
        return <Car size={16} className="text-green-600" />;
      case 'drive':
        return <Car size={16} className="text-green-600" />;
      default:
        return <MapPin size={16} className="text-gray-600" />;
    }
  };

  const getTransportColor = (type: string) => {
    switch (type) {
      case 'walk':
        return 'text-green-600 bg-green-50';
      case 'bus':
        return 'text-blue-600 bg-blue-50';
      case 'train':
        return 'text-purple-600 bg-purple-50';
      case 'taxi':
        return 'text-yellow-600 bg-yellow-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const formatTime = (time: string) => time;

  const formatDuration = (minutes?: number) => {
    if (!minutes) return '';
    return `${minutes}min`;
  };

  const formatDistance = (meters?: number) => {
    if (!meters) return '';
    if (meters >= 1000) {
      return `${(meters / 1000).toFixed(1)}km`;
    }
    return `${meters}m`;
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-white bg-opacity-20 rounded-full p-2">
              <Clock size={20} />
            </div>
            <div>
              <div className="text-2xl font-bold">
                {recommendation.departureCountdownMinutes.toString().padStart(2, '0')}
                <span className="text-sm font-normal ml-1">min</span>
              </div>
              <div className="text-sm opacity-90">{t('chat.routes.departureIn')}</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-lg font-semibold">
              {recommendation.estimatedArrivalTime}
            </div>
            <div className="text-sm opacity-90">
              {t('chat.routes.travelTime')}: {recommendation.totalTravelTimeMinutes} min
            </div>
          </div>
        </div>
      </div>

      {/* Route Summary Icons */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-center space-x-2">
          {recommendation.routeSummaryIcons.map((icon, index) => (
            <React.Fragment key={`${icon}-${index}`}>
              {getTransportIcon(icon)}
              {index < recommendation.routeSummaryIcons.length - 1 && (
                <ArrowRight size={16} className="text-gray-400 mx-1" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Steps */}
      <div className="p-4">
        <div className="space-y-3">
          {recommendation.steps.map((step) => (
            <div key={step.id} className="flex items-start space-x-3">
              {/* Time */}
              <div className="text-sm font-medium text-gray-600 w-12 flex-shrink-0">
                {formatTime(step.startTime)}
              </div>

              {/* Icon */}
              <div className="flex-shrink-0 mt-1">
                {getTransportIcon(step.type)}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">
                      {step.locationName}
                    </div>
                    {step.details?.directionOrDestination && (
                      <div className="text-sm text-gray-600">
                        {step.details.directionOrDestination}
                      </div>
                    )}
                    {step.details?.distanceMeters && (
                      <div className="text-sm text-gray-500">
                        {formatDistance(step.details.distanceMeters)}
                      </div>
                    )}
                    {step.details?.frequencyMinutes && (
                      <div className="text-sm text-gray-500">
                        {t('chat.routes.departuresEvery')}: {step.details.frequencyMinutes}min
                      </div>
                    )}
                    {step.details?.numberOfStops != null && step.details.isExpandable && (
                      <button
                        onClick={() => toggleStepExpansion(step.id)}
                        className="text-sm text-blue-600 hover:text-blue-800 flex items-center space-x-1 mt-1"
                      >
                        <span>{step.details.numberOfStops} {t('chat.routes.stops')}</span>
                        {expandedSteps.has(step.id) ? (
                          <ChevronUp size={14} />
                        ) : (
                          <ChevronDown size={14} />
                        )}
                      </button>
                    )}
                  </div>
                  {step.durationMinutes && (
                    <div className="text-sm font-medium text-blue-600">
                      {formatDuration(step.durationMinutes)}
                    </div>
                  )}
                </div>

                {/* Expanded stops (if applicable) */}
                {expandedSteps.has(step.id) && (() => { const d:any = step.details || {}; return d.stops || d.arrivalStop || d.departureStop; })() && (
                  <div className="mt-2 pl-4 border-l-2 border-gray-200">
                    {(() => { const d:any = step.details || {}; return d.departureStop; })() && (
                      <div className="text-sm text-gray-700 py-1">Start: {(step.details as any).departureStop}</div>
                    )}
                    <div className="text-sm text-gray-600 space-y-1">
                      {(((step.details as any)?.stops) || []).map((name: string, i: number) => (
                        <div key={i} className="py-1">{name}</div>
                      ))}
                    </div>
                    {(() => { const d:any = step.details || {}; return d.arrivalStop; })() && (
                      <div className="text-sm text-gray-700 py-1">End: {(step.details as any).arrivalStop}</div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="p-4 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center justify-between space-x-3">
          {/* Show on Map Button */}
          <button
            onClick={() => onShowOnMap?.(recommendation)}
            className="flex items-center space-x-2 px-4 py-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors border border-blue-200"
            title="Display this route on the map"
          >
            <MapPin size={16} />
            <span className="text-sm font-medium">{t('chat.routes.showOnMap')}</span>
          </button>

          {/* Add to Event Button */}
          {onAddToEvent && (
            <button
              onClick={() => onAddToEvent(recommendation)}
              className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white hover:bg-green-700 rounded-lg transition-colors"
              title="Add this route to an event itinerary"
            >
              <Calendar size={16} />
              <span className="text-sm font-medium">{t('chat.routes.addEvent')}</span>
            </button>
          )}
        </div>
        
        {/* Route Info */}
        {recommendation.navigationUrl && (
          <div className="mt-3 text-center">
            <a
              href={recommendation.navigationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-gray-500 hover:text-gray-700 underline"
            >
{t('chat.routes.openInGoogleMaps')}
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

export default RouteRecommendationCard;
