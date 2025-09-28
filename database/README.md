# Database Setup

This directory contains the PostgreSQL database setup for the Hong Kong Travel application.

## Quick Start

1. **Start the database:**
   ```bash
   cd database
   docker-compose up -d
   ```

2. **The database will automatically:**
   - Create the `hk_travel_db` database
   - Create the `weather` schema
   - Create all necessary tables including the new `weather_ai_cache` table
   - Set up proper permissions
   - Insert sample data

## Database Structure

### Schemas
- `weather` - Contains all weather-related tables

### Tables
- `weather.weather_forecasts` - Stores 9-day weather forecast data
- `weather.weather_ai_cache` - Caches AI-generated weather insights (summaries and strategies)

## Access

- **Database:** `hk_travel_db`
- **User:** `hk_travel_user`
- **Password:** `hk_travel_password`
- **Port:** `5432`
- **pgAdmin:** http://localhost:8080 (admin@hktravel.com / admin123)

## Migrations

The database uses initialization scripts that run automatically when the container starts. All scripts in `init-scripts/` are executed in alphabetical order.

### Adding New Tables

1. Add your table creation SQL to `init-scripts/01-init-database.sql`
2. Use `CREATE TABLE IF NOT EXISTS` to make it safe to run multiple times
3. Include proper permissions and indexes
4. Test by rebuilding the database container

## Troubleshooting

### Reset Database
```bash
docker-compose down -v  # Removes volumes (deletes all data)
docker-compose up -d    # Rebuilds with fresh data
```

### Check Tables
```bash
docker exec -i hk-travel-postgres psql -U hk_travel_user -d hk_travel_db -c "\dt weather.*"
```

### View Logs
```bash
docker logs hk-travel-postgres
```
