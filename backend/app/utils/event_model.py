"""
Event Data Model

This module defines the data model for events with support for both
vector search and full-text search capabilities.
"""

from typing import Optional, List, Dict, Any
from datetime import datetime, date, time
from pydantic import BaseModel, Field, validator
import re


class EventModel(BaseModel):
    """Event data model with validation and search capabilities."""
    
    # Primary fields - matching the tool and Milvus structure
    event_id: Optional[str] = Field(None, description="Unique identifier for the event")
    event_name: str = Field(..., description="Name of the event")
    event_type: str = Field(..., description="Type/category of the event")
    date_start: str = Field(..., description="Start date of the event (string format for flexibility)")
    date_end: Optional[str] = Field(None, description="End date of the event (string format)")
    time_start: Optional[str] = Field(None, description="Start time of the event (string format)")
    time_end: Optional[str] = Field(None, description="End time of the event (string format)")
    price: Optional[float] = Field(0.0, description="Price of the event (default 0 for free)")
    location: str = Field(..., description="Location of the event")
    directions: Optional[str] = Field(None, description="Directions to the event")
    url: Optional[str] = Field(None, description="URL for more information")
    
    # Search and vector fields
    search_text: Optional[str] = Field(None, description="Combined text for full-text search")
    vector: Optional[List[float]] = Field(None, description="Vector representation for similarity search")
    
    # Additional fields for tool compatibility
    similarity_score: Optional[float] = Field(None, description="Similarity score from vector search")
    distance: Optional[float] = Field(None, description="Distance from vector search")
    
    # Metadata
    created_at: Optional[datetime] = Field(None, description="Creation timestamp")
    updated_at: Optional[datetime] = Field(None, description="Last update timestamp")
    
    @validator('event_name')
    def validate_event_name(cls, v):
        if not v or not v.strip():
            raise ValueError('Event name cannot be empty')
        return v.strip()
    
    @validator('event_type')
    def validate_event_type(cls, v):
        if not v or not v.strip():
            raise ValueError('Event type cannot be empty')
        return v.strip()
    
    @validator('location')
    def validate_location(cls, v):
        if not v or not v.strip():
            raise ValueError('Location cannot be empty')
        return v.strip()
    
    @validator('url')
    def validate_url(cls, v):
        if v and v.strip():
            # Basic URL validation
            url_pattern = re.compile(
                r'^https?://'  # http:// or https://
                r'(?:(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,6}\.?|'  # domain...
                r'localhost|'  # localhost...
                r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})'  # ...or ip
                r'(?::\d+)?'  # optional port
                r'(?:/?|[/?]\S+)$', re.IGNORECASE)
            if not url_pattern.match(v):
                raise ValueError('Invalid URL format')
        return v
    
    @validator('price')
    def validate_price(cls, v):
        if v is not None and v < 0:
            raise ValueError('Price cannot be negative')
        return v
    
    @validator('date_end')
    def validate_date_end(cls, v, values):
        if v and 'date_start' in values and values['date_start']:
            try:
                from datetime import datetime
                start_date = datetime.strptime(values['date_start'], '%Y/%m/%d').date()
                end_date = datetime.strptime(v, '%Y/%m/%d').date()
                if end_date < start_date:
                    raise ValueError('End date cannot be before start date')
            except ValueError as e:
                if "time data" not in str(e):
                    raise e
        return v
    
    @validator('time_end')
    def validate_time_end(cls, v, values):
        if v and 'time_start' in values and values['time_start']:
            try:
                from datetime import datetime
                start_time = datetime.strptime(values['time_start'], '%H:%M').time()
                end_time = datetime.strptime(v, '%H:%M').time()
                # Only validate if both dates are the same
                if 'date_start' in values and 'date_end' in values and values['date_start'] == values['date_end']:
                    if end_time < start_time:
                        raise ValueError('End time cannot be before start time on the same day')
            except ValueError as e:
                if "time data" not in str(e):
                    raise e
        return v
    
    def generate_search_text(self) -> str:
        """Generate combined search text for full-text search."""
        search_parts = [
            self.event_name,
            self.event_type,
            self.location,
            self.directions or "",
            str(self.price) if self.price is not None else "",
        ]
        
        # Add date information (already in string format)
        search_parts.append(self.date_start)
        if self.date_end:
            search_parts.append(self.date_end)
        
        # Add time information (already in string format)
        if self.time_start:
            search_parts.append(self.time_start)
        if self.time_end:
            search_parts.append(self.time_end)
        
        return " ".join(filter(None, search_parts))
    
    def to_milvus_data(self) -> Dict[str, Any]:
        """Convert to format suitable for Milvus insertion."""
        return {
            "event_id": self.event_id or f"event_{self.event_name.lower().replace(' ', '_')}",
            "event_name": self.event_name,
            "event_type": self.event_type,
            "location": self.location,
            "price": self.price or 0.0,
            "date_start": self.date_start,
            "date_end": self.date_end,
            "time_start": self.time_start,
            "time_end": self.time_end,
            "directions": self.directions,
            "url": self.url,
            "vector": self.vector or [],
            "search_text": self.search_text or self.generate_search_text(),
        }
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary."""
        return self.dict()
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'EventModel':
        """Create EventModel from dictionary."""
        return cls(**data)
    
    @classmethod
    def from_langchain_event(cls, event_text: str) -> 'EventModel':
        """Create EventModel from langchain event text file."""
        try:
            lines = event_text.strip().split('\n')
            metadata = {}
            content = ""
            
            # Parse the event file
            in_metadata = False
            for line in lines:
                if line.startswith('=== EVENT'):
                    continue
                elif line.startswith('Content:'):
                    content = line.replace('Content:', '').strip()
                elif line.startswith('Metadata:'):
                    in_metadata = True
                    continue
                elif in_metadata and line.strip():
                    if ':' in line:
                        key, value = line.split(':', 1)
                        key = key.strip()
                        value = value.strip()
                        metadata[key] = value
            
            # Create EventModel from metadata
            return cls(
                event_id=metadata.get('event_id'),
                event_name=metadata.get('event_name', ''),
                event_type=metadata.get('event_type', ''),
                date_start=metadata.get('date_start', ''),
                date_end=metadata.get('date_end'),
                time_start=metadata.get('time_start'),
                time_end=metadata.get('time_end'),
                price=float(metadata.get('price', 0)) if metadata.get('price') else 0.0,
                location=metadata.get('location', ''),
                directions=metadata.get('directions'),
                url=metadata.get('url'),
                search_text=content
            )
        except Exception as e:
            raise ValueError(f"Error parsing langchain event: {str(e)}")
    
    def __str__(self) -> str:
        return f"Event: {self.event_name} ({self.event_type}) at {self.location}"


class EventSearchQuery(BaseModel):
    """Query model for event search."""
    
    # Text search
    query_text: Optional[str] = Field(None, description="Text to search for")
    location: Optional[str] = Field(None, description="Location to filter by")
    event_type: Optional[str] = Field(None, description="Event type to filter by")
    
    # Date range
    date_start: Optional[date] = Field(None, description="Search events from this date")
    date_end: Optional[date] = Field(None, description="Search events until this date")
    
    # Price range
    price_min: Optional[float] = Field(None, description="Minimum price")
    price_max: Optional[float] = Field(None, description="Maximum price")
    
    # Vector search
    vector: Optional[List[float]] = Field(None, description="Vector for similarity search")
    
    # Search options
    search_type: str = Field("hybrid", description="Type of search: 'text', 'vector', or 'hybrid'")
    top_k: int = Field(10, description="Number of results to return")
    min_score: Optional[float] = Field(None, description="Minimum similarity score")
    
    def to_milvus_expr(self) -> Optional[str]:
        """Convert to Milvus filter expression."""
        conditions = []
        
        if self.location:
            conditions.append(f'location == "{self.location}"')
        
        if self.event_type:
            conditions.append(f'event_type == "{self.event_type}"')
        
        if self.price_min is not None:
            conditions.append(f'price >= {self.price_min}')
        
        if self.price_max is not None:
            conditions.append(f'price <= {self.price_max}')
        
        if self.date_start:
            conditions.append(f'date_start >= "{self.date_start}"')
        
        if self.date_end:
            conditions.append(f'date_end <= "{self.date_end}"')
        
        return " and ".join(conditions) if conditions else None


