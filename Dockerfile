
# ==================================
# Stage 1: BUILD
# ==================================
FROM node:24.10.0-alpine AS build

RUN npm install --global npm@11.21.3 \
    && test "$(npm --version)" = "11.21.3"

WORKDIR /app

# Copy dependency manifests first
COPY package*.json ./

# Install dependencies
RUN npm ci --strict-allow-scripts

# Copy application source
COPY . .

# Build production application
RUN npm run build


# ==================================
# Stage 2: RUNTIME
# ==================================
FROM nginx:alpine

RUN apk upgrade --no-cache busybox busybox-binsh ssl_client
# Copy Angular production files
COPY --from=build /app/dist/library-frontend/browser/ /usr/share/nginx/html/

COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
