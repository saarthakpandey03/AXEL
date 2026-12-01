FROM python:3.11-slim

WORKDIR /app

# System dependencies
RUN apt-get update && apt-get install -y \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY backend/requirements.txt ./requirements.txt

RUN pip install --no-cache-dir -r requirements.txt

# Copy backend
COPY backend ./backend

# Create required directories
RUN mkdir -p \
    backend/uploads \
    backend/generated_images \
    myDB \
    && useradd --system --uid 10001 --create-home axel \
    && chown -R axel:axel /app

EXPOSE 8000

USER 10001:10001

CMD ["sh", "-c", "exec uvicorn backend.main:app --host 0.0.0.0 --port \"${PORT:-8000}\""]
