FROM node:24-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4173 SYNC_DB=/data/nautilus.sqlite
RUN install -d -m 0700 -o node -g node /data

COPY apps/server/*.mjs ./apps/server/
COPY deploy/database.mjs ./deploy/
# Run node scripts/build.mjs first, or use the dist/ from the same release.
COPY dist/ ./dist/
RUN test -s dist/index.html && test -s dist/sw.js

USER 1000:1000
EXPOSE 4173
HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>process.exit(r.status===200?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "apps/server/index.mjs"]
