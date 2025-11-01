# Frontend Dockerfile (React build + Nginx)

# 1) Build stage
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
# Avoid peer-deps conflicts (e.g., react-swipeable-views vs React 18)
ENV NPM_CONFIG_LEGACY_PEER_DEPS=true
RUN npm ci --legacy-peer-deps || npm i --legacy-peer-deps

COPY . .
# Build-time API base URL (passed via --build-arg)
ARG REACT_APP_BASE_URL
ENV REACT_APP_BASE_URL=${REACT_APP_BASE_URL}

RUN npm run build

# 2) Nginx runtime stage
FROM nginx:1.27-alpine

# Copy SPA build to nginx html dir
COPY --from=builder /app/build /usr/share/nginx/html

# Nginx config with SPA fallback
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
