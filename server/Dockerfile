FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY shared/package.json ./shared/
COPY server/package.json ./server/
RUN npm install --workspace=shared --workspace=server
COPY shared ./shared
COPY server ./server
RUN npm run build --workspace=shared && npm run build --workspace=server
EXPOSE 5000
CMD ["node", "server/dist/index.js"]
