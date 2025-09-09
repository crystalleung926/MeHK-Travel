FROM node:20-slim as builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Build with API base pointing to same host (Nginx will proxy /api)
ENV VITE_API_BASE=/api
RUN npm run build

FROM nginx:1.27-alpine as runner
WORKDIR /usr/share/nginx/html
COPY --from=builder /app/dist/ .
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]



