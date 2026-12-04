FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates fontconfig fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY . .
ENV NODE_ENV=production
CMD ["sh", "-c", "mkdir -p /data/database /data/auth_info_baileys && rm -rf /app/database /app/auth_info_baileys && ln -s /data/database /app/database && ln -s /data/auth_info_baileys /app/auth_info_baileys && exec node index.js"]
