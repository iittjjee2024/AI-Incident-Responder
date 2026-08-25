FROM node:20-alpine AS builder
WORKDIR /app

COPY packages/ui/package.json packages/ui/
RUN cd packages/ui && npm install

COPY packages/ui/ packages/ui/
RUN cd packages/ui && npm run build

# Serve with nginx
FROM nginx:alpine
COPY --from=builder /app/packages/ui/dist /usr/share/nginx/html
COPY packages/ui/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
