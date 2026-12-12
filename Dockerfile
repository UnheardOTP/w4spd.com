FROM nginx:stable-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
RUN rm -rf /usr/share/nginx/html/*
COPY site/ /usr/share/nginx/html/
# Files copied from a Windows share can arrive unreadable to the nginx user
RUN chmod -R a+rX /usr/share/nginx/html /etc/nginx/conf.d

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s CMD wget -q --spider http://127.0.0.1/ || exit 1
