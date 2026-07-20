FROM node:22-alpine

WORKDIR /app

# Create uploads directory for product images
RUN mkdir -p /app/uploads

# Install production dependencies
COPY package.json package-lock.json* ./
RUN npm ci

# Copy source code and config
COPY tsconfig.json drizzle.config.ts ./
COPY src/ ./src/

# Generate Drizzle migrations from the schema
RUN npm run db:generate

EXPOSE 3001

# Run migrations on startup, then start the server with tsx
CMD ["sh", "-c", "npm run db:migrate && npm start"]