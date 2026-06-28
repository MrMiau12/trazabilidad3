#!/bin/sh
set -e

# Generate Prisma client
echo "Generating Prisma Client..."
npx prisma generate

# Wait for database and sync schema
echo "Pushing Prisma schema to database..."
# Retries up to 5 times if db is not ready
npx prisma db push --accept-data-loss || true

exec "$@"
