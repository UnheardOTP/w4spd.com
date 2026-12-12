FROM nginx:stable-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
RUN rm -rf /usr/share/nginx/html/*
COPY site/ /usr/share/nginx/html/
# Put each file's checksum on its link, so proxies and browsers can't serve a stale copy after a deploy
RUN cd /usr/share/nginx/html && for f in app.js style.css img/*; do \
      v=$(md5sum "$f" | cut -c1-8); sed -i "s#\([\"/]\)$f\"#\1$f?v=$v\"#g" index.html 404.html; \
    done
# Files copied from a Windows share can arrive unreadable to the nginx user
RUN chmod -R a+rX /usr/share/nginx/html /etc/nginx/conf.d

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s CMD wget -q --spider http://127.0.0.1/ || exit 1
