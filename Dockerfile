FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Địa chỉ API được ghi thẳng vào trang web lúc build nên phải truyền vào ở bước này
ARG VITE_API_URL=http://localhost:3000/
ARG VITE_SOCKET_URL=ws://localhost:3000/seat
ARG VITE_GOOGLE_CLIENT_ID=
RUN npm run build

FROM nginx:1.29-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
