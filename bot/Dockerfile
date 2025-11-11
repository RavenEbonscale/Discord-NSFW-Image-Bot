FROM node:20-alpine

ENV NODE_ENV=production

WORKDIR /usr/src/app

# Install dependencies (alpine has smaller footprint)
COPY package*.json ./
RUN npm ci --only=production

# Copy source
COPY . .

EXPOSE 3000

CMD ["node", "index.js"]
