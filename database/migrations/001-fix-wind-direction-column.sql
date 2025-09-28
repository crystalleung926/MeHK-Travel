-- Migration: Fix wind_direction column to handle longer values
-- This migration alters the wind_direction column from VARCHAR(200) to TEXT

-- Connect to the database
\c hk_travel_db;

-- Alter the wind_direction column to TEXT type
ALTER TABLE weather.weather_forecasts 
ALTER COLUMN wind_direction TYPE TEXT;

-- Verify the change
\d weather.weather_forecasts;




