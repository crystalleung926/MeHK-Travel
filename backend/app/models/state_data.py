from typing import List, Dict, Any, Optional
from pydantic import BaseModel
from datetime import datetime
import logging

logger = logging.getLogger(__name__)


class WeatherData(BaseModel):
    """Weather information model"""
    location: str
    temperature: Optional[float] = None
    condition: Optional[str] = None
    humidity: Optional[float] = None
    wind_speed: Optional[float] = None
    wind_direction: Optional[str] = None
    precipitation_probability: Optional[float] = None
    timestamp: Optional[datetime] = None
    summary: Optional[str] = None
    warnings: List[str] = []


class EventData(BaseModel):
    """Event information model"""
    event_name: str
    event_type: str
    date_start: str
    date_end: Optional[str] = None
    time: Optional[str] = None
    location: str
    address: Optional[str] = None
    price: Optional[str] = None
    description: Optional[str] = None
    url: Optional[str] = None
    website: Optional[str] = None
    source: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class PlaceData(BaseModel):
    """Place information model"""
    name: str
    address: str
    description: Optional[str] = None
    rating: Optional[float] = None
    price_level: Optional[str] = None
    place_type: Optional[str] = None
    url: Optional[str] = None
    website: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    opening_hours: Optional[Dict[str, Any]] = None
    photos: List[str] = []
    # Additional fields for Google Places
    place_id: Optional[str] = None
    distance: Optional[int] = None  # Distance in meters
    open_now: Optional[bool] = None
    phone: Optional[str] = None


class GooglePlaceData(BaseModel):
    """Google Places API response place model"""
    id: str
    name: str
    position: Dict[str, float]  # {"lat": float, "lng": float}
    distance: Optional[int] = None  # Distance in meters
    rating: Optional[float] = None
    priceLevel: Optional[int] = None
    category: Optional[str] = None
    address: str
    open_now: Optional[bool] = None
    photos: List[Dict[str, Any]] = []
    website: Optional[str] = None
    phone: Optional[str] = None
    description: Optional[str] = None
    
    def to_place_data(self) -> PlaceData:
        """Convert Google Place data to standard PlaceData format"""
        return PlaceData(
            place_id=self.id,
            name=self.name,
            address=self.address,
            description=self.description,
            rating=self.rating,
            price_level=str(self.priceLevel) if self.priceLevel is not None else None,
            place_type=self.category,
            website=self.website,
            latitude=self.position.get("lat"),
            longitude=self.position.get("lng"),
            distance=self.distance,
            open_now=self.open_now,
            phone=self.phone,
            photos=[photo.get("name", "") for photo in self.photos] if self.photos else []
        )


class GooglePlacesResponse(BaseModel):
    """Google Places API search response model"""
    success: bool
    location: Optional[str] = None
    search_type: Optional[str] = None
    places: List[GooglePlaceData] = []
    count: int = 0
    ui_action: Optional[str] = None
    message: Optional[str] = None
    error: Optional[str] = None


class RouteStep(BaseModel):
    """Route step information model"""
    id: str
    type: str  # walk, bus, train, destination, etc.
    startTime: str
    locationName: str
    durationMinutes: Optional[int] = None
    status: str = "upcoming"
    details: Optional[Dict[str, Any]] = None

class RouteData(BaseModel):
    """Route information model - unified for both traditional routes and recommendations"""
    # Core identification
    id: str
    route_id: Optional[str] = None  # For backward compatibility
    
    # Basic info
    name: Optional[str] = None
    description: Optional[str] = None
    
    # Timing information
    departureCountdownMinutes: Optional[int] = None
    totalTravelTimeMinutes: Optional[int] = None
    total_duration: Optional[int] = None  # For backward compatibility
    estimatedArrivalTime: Optional[str] = None
    
    # Route details
    routeSummaryIcons: List[str] = []
    steps: List[RouteStep] = []
    
    # Distance and transportation
    total_distance: Optional[float] = None  # in km
    transportation_mode: Optional[str] = None  # For backward compatibility
    type: Optional[str] = None  # transit, driving, walking, general
    
    # Pricing
    ticketPrice: Optional[Dict[str, Any]] = None
    
    # Map data
    mapData: Optional[Dict[str, Any]] = None
    waypoints: List[Dict[str, Any]] = []  # For backward compatibility
    polyline: Optional[str] = None
    
    # Navigation
    navigationUrl: Optional[str] = None
    map_url: Optional[str] = None  # For backward compatibility
    
    # Metadata
    priority: Optional[int] = None
    created_at: Optional[datetime] = None


class ToolExecutionResult(BaseModel):
    """Tool execution result model"""
    tool_name: str
    tool_call_id: str
    success: bool
    execution_time: Optional[float] = None
    error_message: Optional[str] = None
    raw_result: Optional[str] = None


class StateData(BaseModel):
    """Structured state data model for chat responses"""
    # Core data
    weather: List[WeatherData] = []
    events: List[EventData] = []
    places: List[PlaceData] = []
    routes: List[RouteData] = []
    
    # Tool execution metadata
    tool_results: List[ToolExecutionResult] = []
    total_tools_executed: int = 0
    
    # Session metadata
    conversation_id: str
    session_id: str
    user_id: str
    timestamp: datetime
    
    # Processing metadata
    processing_time: Optional[float] = None
    human_intervention_required: bool = False
    intervention_type: Optional[str] = None
    
    def add_weather(self, weather_data: WeatherData):
        """Add weather data to state"""
        self.weather.append(weather_data)
    
    def add_event(self, event_data: EventData):
        """Add event data to state (prevent duplicates)"""
        # Check for duplicates based on event name, date, and location
        event_key = f"{event_data.event_name}_{event_data.date_start}_{event_data.location}"
        existing_keys = [f"{e.event_name}_{e.date_start}_{e.location}" for e in self.events]
        
        if event_key not in existing_keys:
            self.events.append(event_data)
        else:
            logger.warning(f"Event '{event_data.event_name}' already exists, skipping duplicate")
    
    def add_place(self, place_data: PlaceData):
        """Add place data to state"""
        self.places.append(place_data)
    
    def add_route(self, route_data: RouteData):
        """Add route data to state"""
        self.routes.append(route_data)
    
    def add_tool_result(self, tool_result: ToolExecutionResult):
        """Add tool execution result"""
        self.tool_results.append(tool_result)
        self.total_tools_executed = len(self.tool_results)
    
    def get_summary(self) -> Dict[str, Any]:
        """Get a summary of the state data"""
        return {
            "weather_count": len(self.weather),
            "events_count": len(self.events),
            "places_count": len(self.places),
            "routes_count": len(self.routes),
            "tools_executed": self.total_tools_executed,
            "human_intervention_required": self.human_intervention_required,
            "intervention_type": self.intervention_type
        }
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for JSON serialization"""
        return {
            "weather": [w.dict() for w in self.weather],
            "events": [e.dict() for e in self.events],
            "places": [p.dict() for p in self.places],
            "routes": [r.dict() for r in self.routes],
            "tool_results": [t.dict() for t in self.tool_results],
            "total_tools_executed": self.total_tools_executed,
            "conversation_id": self.conversation_id,
            "session_id": self.session_id,
            "user_id": self.user_id,
            "timestamp": self.timestamp.isoformat(),
            "processing_time": self.processing_time,
            "human_intervention_required": self.human_intervention_required,
            "intervention_type": self.intervention_type,
            "summary": self.get_summary()
        }


