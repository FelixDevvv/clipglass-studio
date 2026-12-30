FROM node:22-slim

# Install FFmpeg and crisp fonts for ASS Opus-gradient subtitle rendering
RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends \
    ffmpeg \
    fonts-dejavu-core \
    fonts-liberation \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package manifests and install production dependencies
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev --no-audit --no-fund || npm install --omit=dev --no-audit --no-fund

# Copy built frontend and server source + assets
COPY dist ./dist
COPY server ./server
COPY public ./public

# Ensure runtime upload/export folders exist
RUN mkdir -p /app/uploads /app/exports

ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080

CMD ["node", "server/index.js"]
