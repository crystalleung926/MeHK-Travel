export interface RouteRecommendation {
  id: string;
  departureCountdownMinutes: number;
  totalTravelTimeMinutes: number;
  estimatedArrivalTime: string;
  routeSummaryIcons: string[];
  steps: RouteStep[];
  ticketPrice?: {
    amount: number;
    currency: string;
  };
  mapData?: {
    startCoordinates: { lat: number; lng: number };
    endCoordinates: { lat: number; lng: number };
    waypoints: { lat: number; lng: number }[];
  };
  navigationUrl?: string;
  alternativeRoutes?: RouteRecommendation[];
  type?: 'transit' | 'driving' | 'walking' | 'general' | 'drive';
  priority?: number;
}

export interface RouteStep {
  id: string;
  type: 'walk' | 'bus' | 'train' | 'taxi' | 'destination';
  startTime: string;
  locationName: string;
  durationMinutes?: number;
  details?: {
    distanceMeters?: number;
    lineIdentifier?: string;
    directionOrDestination?: string;
    frequencyMinutes?: number;
    numberOfStops?: number;
    isExpandable?: boolean;
    platform?: string;
    gate?: string;
    departureStop?: string;
    arrivalStop?: string;
    stops?: string[];
  };
  status?: 'completed' | 'in_progress' | 'upcoming' | 'delayed' | 'cancelled';
}

export interface RouteRecommendationCardProps {
  recommendation: RouteRecommendation;
  onNavigate?: (recommendation: RouteRecommendation) => void;
  onPurchaseTicket?: (recommendation: RouteRecommendation) => void;
  onViewDetails?: (recommendation: RouteRecommendation) => void;
  onSelectAlternative?: (recommendation: RouteRecommendation) => void;
  onShowOnMap?: (recommendation: RouteRecommendation) => void;
}
