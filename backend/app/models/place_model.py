from datetime import datetime, date
from typing import Optional, List, Dict, Any, Union
from pydantic import BaseModel, Field, validator
from enum import Enum
from sqlalchemy import Column, Integer, String, DateTime, Float, Text, JSON, Boolean, Index
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy import create_engine
from sqlalchemy.dialects.postgresql import JSONB
import os

Base = declarative_base()


class PlaceType(str, Enum):
    """Types of places"""
    RESTAURANT = "restaurant"
    ATTRACTION = "attraction"
    SHOPPING = "shopping"
    HOTEL = "hotel"
    TRANSPORT = "transport"
    CULTURAL = "cultural"
    ENTERTAINMENT = "entertainment"
    NATURE = "nature"
    RELIGIOUS = "religious"
    OTHER = "other"


class PlaceDistrict(str, Enum):
    """Hong Kong districts"""
    CENTRAL_WESTERN = "central_western"
    WAN_CHAI = "wan_chai"
    EASTERN = "eastern"
    SOUTHERN = "southern"
    YAU_TSIM_MONG = "yau_tsim_mong"
    SHAM_SHUI_PO = "sham_shui_po"
    KOWLOON_CITY = "kowloon_city"
    WONG_TAI_SIN = "wong_tai_sin"
    KWUN_TONG = "kwun_tong"
    TSUEN_WAN = "tsuen_wan"
    TUEN_MUN = "tuen_mun"
    YUEN_LONG = "yuen_long"
    NORTH = "north"
    TAI_PO = "tai_po"
    SHA_TIN = "sha_tin"
    SAI_KUNG = "sai_kung"
    ISLANDS = "islands"


# Pydantic Models for API responses and data validation
class PlaceLocation(BaseModel):
    """Location information for a place"""
    address: str = Field(..., description="Full address")
    district: PlaceDistrict = Field(..., description="Hong Kong district")
    latitude: Optional[float] = Field(None, ge=-90, le=90, description="Latitude coordinate")
    longitude: Optional[float] = Field(None, ge=-180, le=180, description="Longitude coordinate")
    mtr_station: Optional[str] = Field(None, description="Nearest MTR station")
    walking_time: Optional[int] = Field(None, ge=0, description="Walking time from MTR in minutes")
    
    class Config:
        use_enum_values = True


class PlaceContact(BaseModel):
    """Contact information for a place"""
    phone: Optional[str] = Field(None, description="Phone number")
    email: Optional[str] = Field(None, description="Email address")
    website: Optional[str] = Field(None, description="Website URL")
    social_media: Dict[str, str] = Field(default_factory=dict, description="Social media links")


class PlaceHours(BaseModel):
    """Operating hours for a place"""
    monday: Optional[str] = Field(None, description="Monday hours")
    tuesday: Optional[str] = Field(None, description="Tuesday hours")
    wednesday: Optional[str] = Field(None, description="Wednesday hours")
    thursday: Optional[str] = Field(None, description="Thursday hours")
    friday: Optional[str] = Field(None, description="Friday hours")
    saturday: Optional[str] = Field(None, description="Saturday hours")
    sunday: Optional[str] = Field(None, description="Sunday hours")
    public_holidays: Optional[str] = Field(None, description="Public holiday hours")
    notes: Optional[str] = Field(None, description="Additional notes about hours")


class PlaceRating(BaseModel):
    """Rating information for a place"""
    overall: Optional[float] = Field(None, ge=0, le=5, description="Overall rating (0-5)")
    google_rating: Optional[float] = Field(None, ge=0, le=5, description="Google rating")
    tripadvisor_rating: Optional[float] = Field(None, ge=0, le=5, description="TripAdvisor rating")
    openrice_rating: Optional[float] = Field(None, ge=0, le=5, description="OpenRice rating")
    review_count: Optional[int] = Field(None, ge=0, description="Total number of reviews")


class PlacePricing(BaseModel):
    """Pricing information for a place"""
    price_range: Optional[str] = Field(None, description="Price range (e.g., 'HK$100-200')")
    currency: str = Field(default="HKD", description="Currency code")
    budget_level: Optional[int] = Field(None, ge=1, le=5, description="Budget level (1=very cheap, 5=very expensive)")
    payment_methods: List[str] = Field(default_factory=list, description="Accepted payment methods")


class PlaceModel(BaseModel):
    """Main place model for API responses and data validation"""
    place_id: Optional[str] = Field(None, description="Unique place identifier")
    name: str = Field(..., min_length=1, max_length=200, description="Place name")
    name_zh: Optional[str] = Field(None, max_length=200, description="Chinese name")
    description: Optional[str] = Field(None, description="Place description")
    description_zh: Optional[str] = Field(None, description="Chinese description")
    place_type: PlaceType = Field(..., description="Type of place")
    location: PlaceLocation = Field(..., description="Location information")
    contact: Optional[PlaceContact] = Field(None, description="Contact information")
    hours: Optional[PlaceHours] = Field(None, description="Operating hours")
    rating: Optional[PlaceRating] = Field(None, description="Rating information")
    pricing: Optional[PlacePricing] = Field(None, description="Pricing information")
    
    # Additional fields
    tags: List[str] = Field(default_factory=list, description="Tags for categorization")
    features: List[str] = Field(default_factory=list, description="Special features")
    accessibility: List[str] = Field(default_factory=list, description="Accessibility features")
    languages: List[str] = Field(default_factory=list, description="Supported languages")
    
    # Media
    images: List[str] = Field(default_factory=list, description="Image URLs")
    videos: List[str] = Field(default_factory=list, description="Video URLs")
    
    # Metadata
    is_active: bool = Field(default=True, description="Whether place is active")
    is_verified: bool = Field(default=False, description="Whether place is verified")
    created_at: Optional[datetime] = Field(None, description="Creation timestamp")
    updated_at: Optional[datetime] = Field(None, description="Last update timestamp")
    
    # Search and recommendation fields
    popularity_score: Optional[float] = Field(None, ge=0, le=100, description="Popularity score")
    search_keywords: List[str] = Field(default_factory=list, description="Search keywords")
    similar_places: List[str] = Field(default_factory=list, description="Similar place IDs")
    
    class Config:
        use_enum_values = True
        json_encoders = {
            datetime: lambda v: v.isoformat() if v else None
        }
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for API responses"""
        return self.dict(exclude_none=True)
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'PlaceModel':
        """Create PlaceModel from dictionary"""
        return cls(**data)
    
    def get_display_name(self, language: str = "en") -> str:
        """Get display name in specified language"""
        if language == "zh" and self.name_zh:
            return self.name_zh
        return self.name
    
    def get_display_description(self, language: str = "en") -> str:
        """Get display description in specified language"""
        if language == "zh" and self.description_zh:
            return self.description_zh
        return self.description or ""
    
    def is_open_now(self) -> Optional[bool]:
        """Check if place is currently open (if hours are available)"""
        if not self.hours:
            return None
        
        now = datetime.now()
        weekday = now.strftime("%A").lower()
        current_time = now.strftime("%H:%M")
        
        # This is a simplified check - you might want to implement more sophisticated logic
        hours_field = getattr(self.hours, weekday, None)
        if not hours_field or "closed" in hours_field.lower():
            return False
        
        # Add more sophisticated time parsing logic here
        return True


# SQLAlchemy Model for database storage
class Place(Base):
    """SQLAlchemy model for storing places in database"""
    
    __tablename__ = "places"
    __table_args__ = (
        Index('idx_place_type', 'place_type'),
        Index('idx_district', 'district'),
        Index('idx_rating', 'overall_rating'),
        {'schema': 'places'}
    )
    
    id = Column(Integer, primary_key=True, index=True)
    place_id = Column(String(100), unique=True, index=True, nullable=False)
    name = Column(String(200), nullable=False, index=True)
    name_zh = Column(String(200), nullable=True, index=True)
    description = Column(Text, nullable=True)
    description_zh = Column(Text, nullable=True)
    place_type = Column(String(50), nullable=False, index=True)
    
    # Location fields
    address = Column(Text, nullable=False)
    district = Column(String(50), nullable=False, index=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    mtr_station = Column(String(100), nullable=True)
    walking_time = Column(Integer, nullable=True)
    
    # Contact fields
    phone = Column(String(50), nullable=True)
    email = Column(String(100), nullable=True)
    website = Column(String(500), nullable=True)
    social_media = Column(JSONB, nullable=True)
    
    # Hours (stored as JSON for flexibility)
    hours = Column(JSONB, nullable=True)
    
    # Rating fields
    overall_rating = Column(Float, nullable=True)
    google_rating = Column(Float, nullable=True)
    tripadvisor_rating = Column(Float, nullable=True)
    openrice_rating = Column(Float, nullable=True)
    review_count = Column(Integer, nullable=True)
    
    # Pricing fields
    price_range = Column(String(100), nullable=True)
    currency = Column(String(10), default="HKD")
    budget_level = Column(Integer, nullable=True)
    payment_methods = Column(JSONB, nullable=True)
    
    # Additional fields
    tags = Column(JSONB, nullable=True)
    features = Column(JSONB, nullable=True)
    accessibility = Column(JSONB, nullable=True)
    languages = Column(JSONB, nullable=True)
    images = Column(JSONB, nullable=True)
    videos = Column(JSONB, nullable=True)
    
    # Metadata
    is_active = Column(Boolean, default=True, index=True)
    is_verified = Column(Boolean, default=False)
    popularity_score = Column(Float, nullable=True)
    search_keywords = Column(JSONB, nullable=True)
    similar_places = Column(JSONB, nullable=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_pydantic(self) -> PlaceModel:
        """Convert SQLAlchemy model to Pydantic model"""
        return PlaceModel(
            place_id=self.place_id,
            name=self.name,
            name_zh=self.name_zh,
            description=self.description,
            description_zh=self.description_zh,
            place_type=PlaceType(self.place_type),
            location=PlaceLocation(
                address=self.address,
                district=PlaceDistrict(self.district),
                latitude=self.latitude,
                longitude=self.longitude,
                mtr_station=self.mtr_station,
                walking_time=self.walking_time
            ),
            contact=PlaceContact(
                phone=self.phone,
                email=self.email,
                website=self.website,
                social_media=self.social_media or {}
            ) if any([self.phone, self.email, self.website, self.social_media]) else None,
            hours=PlaceHours(**self.hours) if self.hours else None,
            rating=PlaceRating(
                overall=self.overall_rating,
                google_rating=self.google_rating,
                tripadvisor_rating=self.tripadvisor_rating,
                openrice_rating=self.openrice_rating,
                review_count=self.review_count
            ) if any([self.overall_rating, self.google_rating, self.tripadvisor_rating, 
                     self.openrice_rating, self.review_count]) else None,
            pricing=PlacePricing(
                price_range=self.price_range,
                currency=self.currency,
                budget_level=self.budget_level,
                payment_methods=self.payment_methods or []
            ) if any([self.price_range, self.budget_level, self.payment_methods]) else None,
            tags=self.tags or [],
            features=self.features or [],
            accessibility=self.accessibility or [],
            languages=self.languages or [],
            images=self.images or [],
            videos=self.videos or [],
            is_active=self.is_active,
            is_verified=self.is_verified,
            created_at=self.created_at,
            updated_at=self.updated_at,
            popularity_score=self.popularity_score,
            search_keywords=self.search_keywords or [],
            similar_places=self.similar_places or []
        )
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for API responses"""
        return self.to_pydantic().to_dict()


# Database manager
class PlaceDatabase:
    """Database manager for places"""
    
    def __init__(self, database_url: str = None):
        if database_url is None:
            database_url = os.getenv('DATABASE_URL', 'postgresql://hk_travel_user:hk_travel_password@hk-travel-postgres:5432/hk_travel_db')
        
        self.engine = create_engine(database_url, echo=False)
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=self.engine)
        self.SessionLocal = SessionLocal
    
    def get_session(self):
        """Get database session"""
        return self.SessionLocal()
    
    def save_place(self, place_data: PlaceModel) -> Place:
        """Save place to database"""
        session = self.get_session()
        try:
            # Check if place already exists
            existing = session.query(Place).filter(Place.place_id == place_data.place_id).first()
            
            if existing:
                # Update existing record
                for key, value in place_data.dict(exclude_none=True).items():
                    if hasattr(existing, key):
                        setattr(existing, key, value)
                existing.updated_at = datetime.utcnow()
                session.commit()
                return existing
            else:
                # Create new record
                place_dict = place_data.dict(exclude_none=True)
                # Flatten location data
                if 'location' in place_dict:
                    location = place_dict.pop('location')
                    place_dict.update({
                        'address': location['address'],
                        'district': location['district'],
                        'latitude': location.get('latitude'),
                        'longitude': location.get('longitude'),
                        'mtr_station': location.get('mtr_station'),
                        'walking_time': location.get('walking_time')
                    })
                
                # Flatten contact data
                if 'contact' in place_dict and place_dict['contact']:
                    contact = place_dict.pop('contact')
                    place_dict.update({
                        'phone': contact.get('phone'),
                        'email': contact.get('email'),
                        'website': contact.get('website'),
                        'social_media': contact.get('social_media', {})
                    })
                
                # Flatten rating data
                if 'rating' in place_dict and place_dict['rating']:
                    rating = place_dict.pop('rating')
                    place_dict.update({
                        'overall_rating': rating.get('overall'),
                        'google_rating': rating.get('google_rating'),
                        'tripadvisor_rating': rating.get('tripadvisor_rating'),
                        'openrice_rating': rating.get('openrice_rating'),
                        'review_count': rating.get('review_count')
                    })
                
                # Flatten pricing data
                if 'pricing' in place_dict and place_dict['pricing']:
                    pricing = place_dict.pop('pricing')
                    place_dict.update({
                        'price_range': pricing.get('price_range'),
                        'currency': pricing.get('currency', 'HKD'),
                        'budget_level': pricing.get('budget_level'),
                        'payment_methods': pricing.get('payment_methods', [])
                    })
                
                place = Place(**place_dict)
                session.add(place)
                session.commit()
                session.refresh(place)
                return place
        except Exception as e:
            session.rollback()
            raise e
        finally:
            session.close()
    
    def get_place(self, place_id: str) -> Optional[Place]:
        """Get place by ID"""
        session = self.get_session()
        try:
            return session.query(Place).filter(Place.place_id == place_id).first()
        finally:
            session.close()
    
    def search_places(self, query: str, place_type: Optional[PlaceType] = None, 
                     district: Optional[PlaceDistrict] = None, limit: int = 10) -> List[Place]:
        """Search places by query"""
        session = self.get_session()
        try:
            q = session.query(Place).filter(Place.is_active == True)
            
            if query:
                q = q.filter(
                    Place.name.ilike(f"%{query}%") | 
                    Place.name_zh.ilike(f"%{query}%") |
                    Place.description.ilike(f"%{query}%") |
                    Place.description_zh.ilike(f"%{query}%")
                )
            
            if place_type:
                q = q.filter(Place.place_type == place_type.value)
            
            if district:
                q = q.filter(Place.district == district.value)
            
            return q.limit(limit).all()
        finally:
            session.close()
    
    def get_places_by_type(self, place_type: PlaceType, limit: int = 10) -> List[Place]:
        """Get places by type"""
        session = self.get_session()
        try:
            return session.query(Place).filter(
                Place.place_type == place_type.value,
                Place.is_active == True
            ).limit(limit).all()
        finally:
            session.close()
    
    def get_places_by_district(self, district: PlaceDistrict, limit: int = 10) -> List[Place]:
        """Get places by district"""
        session = self.get_session()
        try:
            return session.query(Place).filter(
                Place.district == district.value,
                Place.is_active == True
            ).limit(limit).all()
        finally:
            session.close()
