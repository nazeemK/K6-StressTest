# Get the k6 binary from the official image
FROM grafana/k6:latest AS k6-bin

FROM node:20-slim
# Copy the k6 binary to the Node image
COPY --from=k6-bin /usr/bin/k6 /usr/bin/k6

WORKDIR /app

# Copy project files
# Since your package.json has no external dependencies, we can just copy everything
COPY . .

# Expose the UI port
EXPOSE 3456

# Start the server
CMD ["node", "server.js"]
