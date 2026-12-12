FROM python:3.12-slim

COPY server.py my-w4spd-contact.xml /app/
RUN chmod -R a+rX /app
USER nobody

EXPOSE 8000
CMD ["python", "-u", "/app/server.py"]
