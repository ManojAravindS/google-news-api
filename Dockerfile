# Use official Node.js light image
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies (production only)
RUN npm ci --only=production

# Copy source code
COPY . .

# Expose port (Cloud Run and AWS set PORT env variable automatically)
EXPOSE 3000

# Start server
CMD ["npm", "run", "server"]
