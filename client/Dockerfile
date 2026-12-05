FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json ./
COPY shared/package.json ./shared/
COPY client/package.json ./client/
RUN npm install --workspace=shared --workspace=client
COPY shared ./shared
COPY client ./client
RUN npm run build --workspace=shared && npm run build --workspace=client

FROM nginx:alpine
COPY --from=builder /app/client/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
