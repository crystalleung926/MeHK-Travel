from flask import Flask
from flask_cors import CORS
from dotenv import load_dotenv
import os
import logging
import sys

from app.config.api_config import initialize_api_config
from app.routes.place import place_bp
from app.routes.chat import chat_bp
from app.routes.weather import weather_bp
from app.routes.places import places_bp
from app.routes.location_permission import location_permission_bp
from app.routes.ai_router import ai_router_bp
from app.routes.search import search_bp
from app.services.scheduler_service import scheduler

def create_app() -> Flask:
    app = Flask(__name__)
    app.url_map.strict_slashes = False  # Allow both /api/v1/place and /api/v1/place/
    load_dotenv()
    
    # Initialize API configuration
    if not initialize_api_config():
        logging.error("❌ Failed to initialize API configuration. Application may not work properly.")
        # Don't exit here - let the application start but log the error
        # This allows for graceful degradation
    
    # Configure logging
    configure_logging(app)
    
    # Configure CORS - Only allow Nginx proxy (same origin)
    CORS(app, resources={
        r"/api/*": {"origins": ["http://localhost:5173", "http://127.0.0.1:5173"]},
        r"/auth/*": {"origins": ["http://localhost:5173", "http://127.0.0.1:5173"]}
    })
    
    # Configure JWT

    app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
    app.config['JWT_ACCESS_TOKEN_EXPIRE_MINUTES'] = int(os.getenv('JWT_ACCESS_TOKEN_EXPIRE_MINUTES', '30'))
    
    # Initialize database - Using absolute imports

    # Register blueprints
    app.register_blueprint(place_bp, url_prefix="/api/v1/place")
    app.register_blueprint(chat_bp, url_prefix="/api/v1/chat")
    app.register_blueprint(weather_bp, url_prefix="/api/v1/weather")
    app.register_blueprint(places_bp, url_prefix="/api/v1/places")
    app.register_blueprint(location_permission_bp, url_prefix="/api/v1")
    app.register_blueprint(ai_router_bp)  # AI Router blueprint (already has /api/v1/ai-router prefix)
    app.register_blueprint(search_bp)  # Search blueprint (already has /api/v1/search prefix)
    
    # Start background scheduler
    scheduler.start()
    
    return app


#logging system
def configure_logging(app):
    """Configure structured logging for the Flask app"""
    # Get worker ID from environment (Gunicorn sets this)
    worker_id = os.getenv('SERVER_SOFTWARE', 'unknown')
    
    # Configure log format with worker identification
    log_format = f'%(asctime)s [%(levelname)s] [Worker-{worker_id}] %(name)s: %(message)s'
    
    # Set up logging
    logging.basicConfig(
        level=logging.INFO,
        format=log_format,
        handlers=[
            logging.StreamHandler(sys.stdout)
        ]
    )
    
    # Set Flask app logger level
    app.logger.setLevel(logging.INFO)
    
