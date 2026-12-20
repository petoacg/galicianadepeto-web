# Galiciana de Peto — pasarela Cloud Run (compatible 1:1 con transport.js)
# Cero dependencias npm externas: usa Node.js 22 nativo (fetch, crypto, http, zlib).
FROM node:22-alpine

ENV NODE_ENV=production
ENV PORT=8080

WORKDIR /app

COPY package.json server.mjs ./

# Ejecutar sin privilegios de root
USER node

EXPOSE 8080

CMD ["node", "server.mjs"]
