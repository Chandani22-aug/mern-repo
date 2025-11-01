# Backend Dockerfile (Node.js Express)
# Multi-stage for smaller runtime image

FROM node:20-alpine AS base
WORKDIR /app
ENV NODE_ENV=production

# Install dependencies first (better cache)
COPY package*.json ./
RUN npm ci --only=production || npm i --only=production

# Copy rest of the backend source
COPY . .

# Expose API port
EXPOSE 8000

# Create uploads directory if not present
RUN mkdir -p /app/uploads

# Start the server
CMD ["node", "index.cjs"]
