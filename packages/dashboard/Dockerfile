FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# In a monorepo, standalone mirrors the repo structure — server.js lives at the nested path
COPY packages/dashboard/.next/standalone ./
COPY packages/dashboard/.next/static ./packages/dashboard/.next/static

EXPOSE 3000
CMD ["node", "packages/dashboard/server.js"]
