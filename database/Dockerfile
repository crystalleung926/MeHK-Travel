FROM postgres:15-alpine

# Set environment variables
ENV POSTGRES_DB=hk_travel_db
ENV POSTGRES_USER=hk_travel_user
ENV POSTGRES_PASSWORD=hk_travel_password
ENV POSTGRES_INITDB_ARGS="--encoding=UTF-8 --lc-collate=C --lc-ctype=C"

# Copy initialization script
COPY init-scripts/01-init-database.sql /docker-entrypoint-initdb.d/

# Set proper permissions
RUN chmod 644 /docker-entrypoint-initdb.d/01-init-database.sql

# Expose port
EXPOSE 5432

# Use the default postgres entrypoint
CMD ["postgres"]
