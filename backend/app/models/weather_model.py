from datetime import datetime, date, timedelta
from typing import Optional, List, Dict, Any
from sqlalchemy import Column, Integer, String, DateTime, Date, Float, Text, JSON, UniqueConstraint, CheckConstraint
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy import create_engine, text
from sqlalchemy.dialects.postgresql import JSONB
import os

Base = declarative_base()

class WeatherForecast(Base):
    """Weather forecast model for storing Hong Kong weather data"""
    
    __tablename__ = "weather_forecasts"
    __table_args__ = (
        UniqueConstraint('forecast_date', 'location', name='unique_forecast_date_location'),
        {'schema': 'weather'}
    )
    
    id = Column(Integer, primary_key=True, index=True)
    forecast_date = Column(Date, nullable=False, index=True)
    location = Column(String(100), nullable=False, default="Hong Kong")
    temperature_min = Column(Float, nullable=True)
    temperature_max = Column(Float, nullable=True)
    temperature_avg = Column(Float, nullable=True)
    humidity_min = Column(Float, nullable=True)
    humidity_max = Column(Float, nullable=True)
    humidity_avg = Column(Float, nullable=True)
    weather_condition = Column(String(500), nullable=True)  # e.g., "Sunny", "Rainy", "Cloudy"
    weather_description = Column(Text, nullable=True)
    wind_speed = Column(Float, nullable=True)
    wind_direction = Column(Text, nullable=True)
    precipitation_probability = Column(Float, nullable=True)
    uv_index = Column(Integer, nullable=True)
    visibility = Column(Float, nullable=True)
    pressure = Column(Float, nullable=True)
    raw_data = Column(JSONB, nullable=True)  # Store full API response
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for API responses"""
        return {
            "id": self.id,
            "forecast_date": self.forecast_date.isoformat() if self.forecast_date else None,
            "location": self.location,
            "temperature": {
                "min": self.temperature_min,
                "max": self.temperature_max,
                "avg": self.temperature_avg
            },
            "humidity": {
                "min": self.humidity_min,
                "max": self.humidity_max,
                "avg": self.humidity_avg
            },
            "weather_condition": self.weather_condition,
            "weather_description": self.weather_description,
            "wind": {
                "speed": self.wind_speed,
                "direction": self.wind_direction
            },
            "precipitation_probability": self.precipitation_probability,
            "uv_index": self.uv_index,
            "visibility": self.visibility,
            "pressure": self.pressure,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }
    
    def get_weather_rating(self) -> int:
        """Get weather rating for event planning (1-5 scale)"""
        if not self.weather_condition:
            return 3  # Default neutral rating
        
        condition = self.weather_condition.lower()
        
        # Perfect weather conditions
        if any(word in condition for word in ["sunny", "clear", "partly cloudy"]):
            return 5
        # Good weather conditions
        elif any(word in condition for word in ["cloudy", "overcast", "haze"]):
            return 4
        # Moderate weather conditions
        elif any(word in condition for word in ["light rain", "drizzle", "mist"]):
            return 3
        # Poor weather conditions
        elif any(word in condition for word in ["rain", "shower", "thunderstorm"]):
            return 2
        # Very poor weather conditions
        elif any(word in condition for word in ["heavy rain", "storm", "typhoon"]):
            return 1
        else:
            return 3  # Default neutral rating

class WeatherDatabase:
    """Database manager for weather data"""
    
    def __init__(self, database_url: str = None):
        if database_url is None:
            database_url = os.getenv('DATABASE_URL', 'postgresql://hk_travel_user:hk_travel_password@hk-travel-postgres:5432/hk_travel_db')
        
        self.engine = create_engine(database_url, echo=False)
        # Don't create tables here - they're created by the init script
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=self.engine)
        self.SessionLocal = SessionLocal
    
    def get_session(self):
        """Get database session"""
        return self.SessionLocal()
    
    def save_weather_forecast(self, weather_data: Dict[str, Any]) -> WeatherForecast:
        """Save weather forecast to database"""
        session = self.get_session()
        try:
            # Check if forecast already exists for this date
            existing = session.query(WeatherForecast).filter(
                WeatherForecast.forecast_date == weather_data['forecast_date'],
                WeatherForecast.location == weather_data['location']
            ).first()
            
            if existing:
                # Update existing record
                for key, value in weather_data.items():
                    if hasattr(existing, key):
                        setattr(existing, key, value)
                existing.updated_at = datetime.utcnow()
                session.commit()
                return existing
            else:
                # Create new record
                forecast = WeatherForecast(**weather_data)
                session.add(forecast)
                session.commit()
                session.refresh(forecast)
                return forecast
        except Exception as e:
            session.rollback()
            raise e
        finally:
            session.close()
    
    def get_weather_forecast(self, forecast_date: date, location: str = "Hong Kong") -> Optional[WeatherForecast]:
        """Get weather forecast for specific date"""
        session = self.get_session()
        try:
            return session.query(WeatherForecast).filter(
                WeatherForecast.forecast_date == forecast_date,
                WeatherForecast.location == location
            ).first()
        finally:
            session.close()
    
    def get_weather_forecasts(self, start_date: date, end_date: date, location: str = "Hong Kong") -> List[WeatherForecast]:
        """Get weather forecasts for date range"""
        session = self.get_session()
        try:
            return session.query(WeatherForecast).filter(
                WeatherForecast.forecast_date >= start_date,
                WeatherForecast.forecast_date <= end_date,
                WeatherForecast.location == location
            ).order_by(WeatherForecast.forecast_date).all()
        finally:
            session.close()
    
    def get_latest_weather(self, location: str = "Hong Kong") -> Optional[WeatherForecast]:
        """Get latest weather forecast"""
        session = self.get_session()
        try:
            return session.query(WeatherForecast).filter(
                WeatherForecast.location == location
            ).order_by(WeatherForecast.forecast_date.desc()).first()
        finally:
            session.close()
    
    def get_recent_current_weather(self, location: str = "Hong Kong", minutes: int = 30) -> Optional[WeatherForecast]:
        """Get recent current weather data within specified minutes"""
        session = self.get_session()
        try:
            cutoff_time = datetime.utcnow() - timedelta(minutes=minutes)
            return session.query(WeatherForecast).filter(
                WeatherForecast.location == location,
                WeatherForecast.forecast_date == date.today(),  # Current day
                WeatherForecast.created_at >= cutoff_time
            ).order_by(WeatherForecast.created_at.desc()).first()
        finally:
            session.close()
    
    def save_current_weather(self, weather_data: WeatherForecast) -> WeatherForecast:
        """Save current weather data to database"""
        session = self.get_session()
        try:
            # Check if current weather already exists for today
            existing = session.query(WeatherForecast).filter(
                WeatherForecast.forecast_date == weather_data.forecast_date,
                WeatherForecast.location == weather_data.location
            ).first()
            
            if existing:
                # Update existing record
                for attr in ['temperature_min', 'temperature_max', 'temperature_avg', 
                           'humidity_avg', 'weather_condition', 'weather_description',
                           'wind_speed', 'wind_direction', 'precipitation_probability',
                           'uv_index', 'visibility', 'pressure', 'raw_data']:
                    if hasattr(weather_data, attr):
                        setattr(existing, attr, getattr(weather_data, attr))
                existing.updated_at = datetime.utcnow()
                session.commit()
                return existing
            else:
                # Create new record
                session.add(weather_data)
                session.commit()
                session.refresh(weather_data)
                return weather_data
        except Exception as e:
            session.rollback()
            raise e
        finally:
            session.close()

    def cleanup_old_data(self, days_to_keep: int = 30):
        """Clean up old weather data"""
        session = self.get_session()
        try:
            cutoff_date = datetime.now().date() - timedelta(days=days_to_keep)
            session.query(WeatherForecast).filter(
                WeatherForecast.forecast_date < cutoff_date
            ).delete()
            session.commit()
        except Exception as e:
            session.rollback()
            raise e
        finally:
            session.close()
    
    def clear_all_weather_data(self) -> int:
        """Clear all weather data from database"""
        session = self.get_session()
        try:
            # Count records before deletion
            count = session.query(WeatherForecast).count()
            
            # Delete all weather forecast records
            session.query(WeatherForecast).delete()
            session.commit()
            
            return count
        except Exception as e:
            session.rollback()
            raise e
        finally:
            session.close()


# AI cache model (uses separate SQL migration under schema weather)
from sqlalchemy.dialects.postgresql import JSONB as _JSONB

class WeatherAICache(Base):
    __tablename__ = "weather_ai_cache"
    __table_args__ = ({'schema': 'weather'})

    id = Column(Integer, primary_key=True)
    cache_key = Column(String(128), unique=True, nullable=False)
    location = Column(String(100), nullable=False, default="Hong Kong")
    lang = Column(String(10), nullable=False, default="tc")
    warning_summaries = Column(_JSONB, nullable=False, default=list)
    strategies = Column(_JSONB, nullable=False, default=list)
    source_payload = Column(_JSONB, nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)


class WeatherAICacheDB:
    def __init__(self, engine):
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        self.SessionLocal = SessionLocal

    def get_session(self):
        return self.SessionLocal()

    def get_by_key(self, cache_key: str) -> Optional[WeatherAICache]:
        session = self.get_session()
        try:
            return session.query(WeatherAICache).filter(WeatherAICache.cache_key == cache_key).first()
        finally:
            session.close()

    def upsert(self, cache_key: str, data: Dict[str, Any]) -> WeatherAICache:
        session = self.get_session()
        try:
            existing = session.query(WeatherAICache).filter(WeatherAICache.cache_key == cache_key).first()
            if existing:
                for k, v in data.items():
                    if hasattr(existing, k):
                        setattr(existing, k, v)
                existing.updated_at = datetime.utcnow()
                session.commit()
                return existing
            else:
                record = WeatherAICache(cache_key=cache_key, **data)
                session.add(record)
                session.commit()
                session.refresh(record)
                return record
        except Exception as e:
            session.rollback()
            raise e
        finally:
            session.close()