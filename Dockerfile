FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
WORKDIR /usr/share/nginx/html
COPY index.html style.css app.js worlds.js sw.js logo.svg credits.html ./
COPY assets/ assets/
COPY modules/ modules/
