#!/usr/bin/env python3
"""
Background Scheduler Service
Handles scheduled tasks like weather updates
"""

import threading
import time
import logging
from datetime import datetime, timedelta
from typing import Optional
from app.services.weather_service import HongKongWeatherService

logger = logging.getLogger(__name__)

class SchedulerService:
    """Background scheduler for periodic tasks"""
    
    def __init__(self):
        self.running = False
        self.thread: Optional[threading.Thread] = None
        self.weather_service = HongKongWeatherService()
        
    def start(self):
        """Start the background scheduler"""
        if self.running:
            logger.warning("Scheduler is already running")
            return
            
        self.running = True
        self.thread = threading.Thread(target=self._run_scheduler, daemon=True)
        self.thread.start()
        logger.info("Background scheduler started")
        
    def stop(self):
        """Stop the background scheduler"""
        self.running = False
        if self.thread:
            self.thread.join(timeout=5)
        logger.info("Background scheduler stopped")
        
    def _run_scheduler(self):
        """Main scheduler loop"""
        logger.info("Scheduler thread started")
        
        # Run weather update immediately on startup
        self._update_weather_data()
        
        # Calculate next update time (daily at 6 AM)
        next_update = self._get_next_update_time()
        
        while self.running:
            try:
                current_time = datetime.now()
                
                # Check if it's time for weather update
                if current_time >= next_update:
                    self._update_weather_data()
                    next_update = self._get_next_update_time()
                    
                # Sleep for 1 minute before checking again
                time.sleep(60)
                
            except Exception as e:
                logger.error(f"Scheduler error: {e}")
                time.sleep(60)  # Continue running even if there's an error
                
        logger.info("Scheduler thread stopped")
        
    def _get_next_update_time(self) -> datetime:
        """Calculate next weather update time (daily at 6 AM)"""
        now = datetime.now()
        next_update = now.replace(hour=6, minute=0, second=0, microsecond=0)
        
        # If it's already past 6 AM today, schedule for tomorrow
        if now >= next_update:
            next_update += timedelta(days=1)
            
        return next_update
        
    def _update_weather_data(self):
        """Update weather data from Hong Kong Observatory"""
        try:
            logger.info("Starting scheduled weather data update...")
            
            # Update weather forecasts
            forecasts = self.weather_service.update_weather_forecasts()
            logger.info(f"Successfully updated {len(forecasts)} weather forecasts")
            
            # Clean up old data (keep last 30 days)
            self.weather_service.cleanup_old_data(days_to_keep=30)
            logger.info("Weather data cleanup completed")
            
            logger.info("Scheduled weather data update completed successfully")
            
        except Exception as e:
            logger.error(f"Scheduled weather data update failed: {e}")
            
    def trigger_weather_update(self):
        """Manually trigger weather update"""
        logger.info("Manual weather update triggered")
        self._update_weather_data()

# Global scheduler instance
scheduler = SchedulerService()
