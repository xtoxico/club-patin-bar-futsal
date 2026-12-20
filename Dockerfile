FROM nginx:alpine
COPY index.html style.css manifest.json /usr/share/nginx/html/
COPY src /usr/share/nginx/html/src
EXPOSE 80
