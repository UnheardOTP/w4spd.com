"""Receives the contact form and emails it. Standard library only.

Settings come from the environment (see .env.example), so no address or
password is ever part of the website or the repository.
"""
import ipaddress
import json
import os
import re
import smtplib
import ssl
import sys
import threading
import time
from email.message import EmailMessage
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

SMTP_HOST = os.environ.get("SMTP_HOST", "smtp.gmail.com").strip()
SMTP_PORT = int(os.environ.get("SMTP_PORT", "587"))
SMTP_USER = os.environ.get("SMTP_USER", "").strip()
# Google shows app passwords in groups of four; the spaces are not part of it
SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD", "").replace(" ", "").strip()
CONTACT_TO = os.environ.get("CONTACT_TO", "").strip() or SMTP_USER

MAX_BODY = 16 * 1024
PER_VISITOR, TOTAL, WINDOW = 5, 30, 3600   # messages per hour

EMAIL_RE = re.compile(r"^[^@\s<>,;:\"]+@[^@\s<>,;:\"]+\.[^@\s<>,;:\"]+$")

_sent = []   # (time, visitor)
_lock = threading.Lock()


def one_line(text, limit):
    """Strip control characters so a value can't add mail headers."""
    return " ".join("".join(c if c.isprintable() else " " for c in text).split())[:limit]


def visitor_address(forwarded_for, peer):
    """The visitor's address, looking past a reverse proxy on the local network."""
    chain = [a.strip() for a in (forwarded_for or "").split(",") if a.strip()]
    if not chain:
        return peer
    try:
        if len(chain) > 1 and ipaddress.ip_address(chain[-1]).is_private:
            return chain[-2]
    except ValueError:
        pass
    return chain[-1]


def allow(visitor, now=None):
    now = time.time() if now is None else now
    with _lock:
        _sent[:] = [(t, v) for t, v in _sent if now - t < WINDOW]
        if len(_sent) >= TOTAL or sum(v == visitor for _, v in _sent) >= PER_VISITOR:
            return False
        _sent.append((now, visitor))
        return True


def send(name, email, message):
    mail = EmailMessage()
    mail["From"] = SMTP_USER
    mail["To"] = CONTACT_TO
    mail["Reply-To"] = email
    mail["Subject"] = f"w4spd.com message from {name}"
    mail.set_content(f"From: {name} <{email}>\n\n{message}\n")
    with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=15) as smtp:
        smtp.starttls(context=ssl.create_default_context())
        smtp.login(SMTP_USER, SMTP_PASSWORD)
        smtp.send_message(mail)


def handle(data, visitor):
    """Returns the HTTP status for a parsed submission."""
    if not isinstance(data, dict):
        return 400
    if data.get("website"):          # hidden field that only bots fill in
        return 200
    fields = [data.get(k) for k in ("name", "email", "message")]
    if not all(isinstance(f, str) for f in fields):
        return 400
    name, email, message = one_line(fields[0], 100), fields[1].strip(), fields[2].strip()
    if not (name and message and len(message) <= 4000 and len(email) <= 200
            and email.isascii() and EMAIL_RE.match(email)):
        return 400
    if not (SMTP_USER and SMTP_PASSWORD):
        print("contact: SMTP_USER and SMTP_PASSWORD are not set", file=sys.stderr, flush=True)
        return 503
    if not allow(visitor):
        return 429
    try:
        send(name, email, message)
    except (OSError, smtplib.SMTPException) as err:
        print(f"contact: sending failed: {err}", file=sys.stderr, flush=True)
        return 502
    print("contact: message sent", flush=True)
    return 200


class Handler(BaseHTTPRequestHandler):
    server_version = "contact"
    sys_version = ""
    timeout = 20

    def do_POST(self):
        status = 400
        try:
            length = int(self.headers.get("Content-Length", "0"))
            # Requiring JSON stops other sites from posting here with a plain form
            if self.path != "/api/contact":
                status = 404
            elif self.headers.get_content_type() != "application/json":
                status = 415
            elif not 0 < length <= MAX_BODY:
                status = 413
            else:
                data = json.loads(self.rfile.read(length))
                visitor = visitor_address(self.headers.get("X-Forwarded-For"), self.client_address[0])
                status = handle(data, visitor)
        except (ValueError, UnicodeError):
            status = 400
        self.send_response(status)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def log_message(self, *args):
        pass   # no visitor addresses in the log


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", int(os.environ.get("PORT", "8000"))), Handler).serve_forever()
