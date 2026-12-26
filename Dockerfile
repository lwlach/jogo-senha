FROM nginx:stable-alpine
COPY dist/index.html /usr/share/nginx/html/
