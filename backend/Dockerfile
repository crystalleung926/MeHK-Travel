FROM python:3.11-slim

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy requirements and install
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Copy source
COPY . .

# Waitress runs the Flask application factory
ENV PORT=5001
EXPOSE 5001

CMD ["waitress-serve", "--host=0.0.0.0", "--port=5001", "--threads=4", "wsgi:application"]


