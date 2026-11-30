FROM node:20-slim
WORKDIR /app

# Install build tools for native modules (better-sqlite3 + grpc)
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 3010 3011 3012 3013 3014 3015

CMD ["npm", "start"]
