-- Hong Kong Travel Database Initialization Script
-- This script creates the necessary schemas and tables for the application
-- SAFE TO RUN MULTIPLE TIMES - Uses IF NOT EXISTS and conditional logic

-- Create weather schema
CREATE SCHEMA IF NOT EXISTS weather;

-- Create weather_forecasts table
CREATE TABLE IF NOT EXISTS weather.weather_forecasts (
    id SERIAL PRIMARY KEY,
    forecast_date DATE NOT NULL,
    location VARCHAR(100) NOT NULL DEFAULT 'Hong Kong',
    temperature_min FLOAT,
    temperature_max FLOAT,
    temperature_avg FLOAT,
    humidity_min FLOAT,
    humidity_max FLOAT,
    humidity_avg FLOAT,
    weather_condition VARCHAR(500),
    weather_description TEXT,
    wind_speed FLOAT,
    wind_direction TEXT,
    precipitation_probability FLOAT,
    uv_index INTEGER,
    visibility FLOAT,
    pressure FLOAT,
    raw_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT unique_forecast_date_location UNIQUE (forecast_date, location),
    CONSTRAINT check_temperature_min CHECK (temperature_min IS NULL OR temperature_min >= -50 AND temperature_min <= 60),
    CONSTRAINT check_temperature_max CHECK (temperature_max IS NULL OR temperature_max >= -50 AND temperature_max <= 60),
    CONSTRAINT check_humidity CHECK (humidity_avg IS NULL OR humidity_avg >= 0 AND humidity_avg <= 100),
    CONSTRAINT check_precipitation CHECK (precipitation_probability IS NULL OR precipitation_probability >= 0 AND precipitation_probability <= 100),
    CONSTRAINT check_uv_index CHECK (uv_index IS NULL OR uv_index >= 0 AND uv_index <= 15)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_weather_forecasts_date ON weather.weather_forecasts(forecast_date);
CREATE INDEX IF NOT EXISTS idx_weather_forecasts_location ON weather.weather_forecasts(location);
CREATE INDEX IF NOT EXISTS idx_weather_forecasts_created_at ON weather.weather_forecasts(created_at);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_weather_forecasts_updated_at 
    BEFORE UPDATE ON weather.weather_forecasts 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create weather AI cache table for storing LLM-generated insights
CREATE TABLE IF NOT EXISTS weather.weather_ai_cache (
    id SERIAL PRIMARY KEY,
    cache_key VARCHAR(128) UNIQUE NOT NULL,
    location VARCHAR(100) NOT NULL DEFAULT 'Hong Kong',
    lang VARCHAR(10) NOT NULL DEFAULT 'tc',
    warning_summaries JSONB NOT NULL DEFAULT '[]'::jsonb,
    strategies JSONB NOT NULL DEFAULT '[]'::jsonb,
    source_payload JSONB NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helper index for cache lookups
CREATE INDEX IF NOT EXISTS idx_weather_ai_cache_key ON weather.weather_ai_cache(cache_key);

-- Update trigger to maintain updated_at for AI cache
CREATE OR REPLACE FUNCTION weather.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_weather_ai_cache_updated_at ON weather.weather_ai_cache;
CREATE TRIGGER trg_weather_ai_cache_updated_at
BEFORE UPDATE ON weather.weather_ai_cache
FOR EACH ROW EXECUTE FUNCTION weather.set_updated_at();

-- Insert sample data only if table is empty (safe for rebuilds)
INSERT INTO weather.weather_forecasts (
    forecast_date, 
    location, 
    temperature_min, 
    temperature_max, 
    temperature_avg, 
    humidity_avg, 
    weather_condition, 
    weather_description,
    wind_speed,
    wind_direction,
    precipitation_probability,
    uv_index,
    visibility,
    pressure
) 
SELECT * FROM (VALUES 
(
    CURRENT_DATE, 
    'Hong Kong', 
    22.0, 
    28.0, 
    25.0, 
    75.0, 
    'Partly Cloudy', 
    'Partly cloudy with occasional sunshine',
    15.0,
    'SE',
    20.0,
    6,
    10.0,
    1013.25
),
(
    CURRENT_DATE + INTERVAL '1 day', 
    'Hong Kong', 
    20.0, 
    26.0, 
    23.0, 
    80.0, 
    'Cloudy', 
    'Overcast with light winds',
    12.0,
    'E',
    30.0,
    4,
    8.0,
    1012.50
)
) AS sample_data(forecast_date, location, temperature_min, temperature_max, temperature_avg, humidity_avg, weather_condition, weather_description, wind_speed, wind_direction, precipitation_probability, uv_index, visibility, pressure)
WHERE NOT EXISTS (SELECT 1 FROM weather.weather_forecasts LIMIT 1);

-- Grant permissions to the application user
GRANT USAGE ON SCHEMA weather TO hk_travel_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA weather TO hk_travel_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA weather TO hk_travel_user;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA weather TO hk_travel_user;

-- Set default privileges for future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA weather GRANT ALL ON TABLES TO hk_travel_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA weather GRANT ALL ON SEQUENCES TO hk_travel_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA weather GRANT EXECUTE ON FUNCTIONS TO hk_travel_user;

-- Log successful initialization
DO $$
BEGIN
    RAISE NOTICE 'Hong Kong Travel Database initialized successfully!';
    RAISE NOTICE 'Weather schema and tables created.';
    RAISE NOTICE 'Sample data inserted for testing (only if table was empty).';
    RAISE NOTICE 'This script is safe to run multiple times - existing data is preserved.';
END $$;
