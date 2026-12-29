# One image for the API, the worker, the one-time setup and the tests. Built from the project root.
FROM node:22-bookworm-slim
WORKDIR /app

# Prisma's migration tool needs OpenSSL.
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*

# Package files first, so code changes do not reinstall everything.
# The install also runs `prisma generate`, which needs the schema.
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/
COPY server/prisma.config.ts server/
COPY server/prisma/schema.prisma server/prisma/
RUN npm ci --workspace server

COPY server server
WORKDIR /app/server
CMD ["npx", "tsx", "src/server.ts"]
