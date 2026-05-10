FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Standalone output traces all deps into .next/standalone — no npm install needed
COPY packages/dashboard/.next/standalone ./
COPY packages/dashboard/.next/static ./.next/static
COPY packages/dashboard/public ./public

EXPOSE 3000
CMD ["node", "server.js"]
