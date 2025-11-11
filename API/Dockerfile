FROM node:20-slim

# Set a sane production env and default port (compose can override via env)
ENV NODE_ENV=production
ENV PORT=5000

WORKDIR /usr/src/app

# Install build deps required by some native modules (keytar uses libsecret)
RUN apt-get update && \
    apt-get install -y --no-install-recommends build-essential python3 make g++ libsecret-1-dev ca-certificates curl && \
    rm -rf /var/lib/apt/lists/*

# Copy package files first to leverage Docker cache
COPY package*.json ./

# Install production dependencies
RUN npm ci --only=production

# Copy app sources
COPY . .

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=10s --retries=3 CMD curl -f http://localhost:5000/ || exit 1

CMD ["node", "server.js"]
