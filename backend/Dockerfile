FROM python:3.11-slim

# Install system dependencies (minimal for psycopg2-binary)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    build-essential \
    gcc \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy requirements and install with optimizations
COPY requirements-minimal.txt ./requirements.txt
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir --timeout=1000 -r requirements.txt

# Copy source - copy the app directory contents to /app
COPY app/ ./app/
COPY wsgi.py ./

# Waitress runs the Flask application factory
ENV PORT=5001
EXPOSE 5001

CMD ["waitress-serve", "--host=0.0.0.0", "--port=5001", "--threads=4", "wsgi:application"]


