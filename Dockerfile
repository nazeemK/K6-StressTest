FROM node:20-slim

# Install dependencies and k6
RUN apt-get update && apt-get install -y wget ca-certificates && \
    wget -q https://dl.k6.io/gh/deb/k6-latest-amd64.deb && \
    dpkg -i k6-latest-amd64.deb && \
    rm k6-latest-amd64.deb && \
    apt-get clean && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy project files
# Since your package.json has no external dependencies, we can just copy everything
COPY . .

# Expose the UI port
EXPOSE 3456

# Start the server
CMD ["node", "server.js"]
