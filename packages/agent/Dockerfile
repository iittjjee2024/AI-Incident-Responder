FROM node:20-alpine AS builder
WORKDIR /app

# Copy workspace config
COPY package.json package-lock.json* ./
COPY packages/shared/package.json packages/shared/
COPY packages/agent/package.json packages/agent/

# Install dependencies
RUN npm install --workspace=packages/shared --workspace=packages/agent

# Copy source
COPY packages/shared/ packages/shared/
COPY packages/agent/ packages/agent/
COPY tsconfig.base.json ./

# Build
RUN npm run build --workspace=packages/shared
RUN npm run build --workspace=packages/agent

# Production image
FROM node:20-alpine
WORKDIR /app

COPY --from=builder /app/packages/agent/dist ./dist
COPY --from=builder /app/packages/agent/package.json ./
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 3001
CMD ["node", "dist/index.js"]
