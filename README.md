# w4spd.com

Website for W4SPD: static pages served by nginx in Docker, plus a small service
that emails the contact form.

```
site/                the website (edit these)
contact/             contact form mail service
.env.example         mail settings for the contact form
Dockerfile           nginx:stable-alpine + the site
nginx.conf           caching, security headers, 404
deploy.sh            build and run by hand on the server
.github/workflows/   build and deploy on every push
docker-compose.yml   alternative, for the Compose Manager plugin
```

## Deploying

Pushing to `main` runs `.github/workflows/main.yml`. It builds both images,
pushes them to GitHub's container registry, connects to the server over
Tailscale and restarts the `w4spd-site` (port 8088) and `w4spd-contact`
containers.

The repository needs these Actions secrets (Settings > Secrets and variables >
Actions):

| Secret | What it is |
| --- | --- |
| `TS_OAUTH_CLIENT_ID`, `TS_OAUTH_SECRET` | Tailscale OAuth client allowed to use `tag:ci` |
| `SERVER_HOST` | the server's Tailscale name or IP |
| `SERVER_USER`, `SERVER_PASSWORD` | SSH login for the server |

On Unraid, turn on "Preserve user defined networks" under Settings > Docker
(with Docker stopped), so the network the two containers share survives a
restart.

To build and run on the server by hand instead, copy this folder there and run
`sh deploy.sh`, or `docker compose up -d --build`.

## Contact form

The form is emailed to you through Gmail. Your address and password stay on the
server, never in the website or this repository.

1. In your Google Account, turn on 2-Step Verification, then create an app
   password at <https://myaccount.google.com/apppasswords>.
2. On the Unraid Docker page, click the `w4spd-contact` icon, choose **Edit**,
   fill in the Gmail address, app password and delivery address, and click
   **Apply**. Later deploys keep these values.

3. Send yourself a test message from the site. If it doesn't arrive, run
   `docker logs w4spd-contact`.

## Weather station

The top bar shows "QTH WX" readings from the W4SPDWX station when the service has Xweather API keys,
which are free for PWSweather station owners.

1. Sign up from <https://www.pwsweather.com/contributor-plan/> and create an
   application to get a client ID and secret.
2. On the Unraid Docker page, edit `w4spd-contact`, enter both and click
   **Apply**.

It stays hidden without keys or when the last reading is over 3 hours
old. Readings are cached for 10 minutes.

## Visitor statistics

[GoatCounter](https://www.goatcounter.com/) runs as `w4spd-stats`. It sets no
cookies and leaves out bots. The page reports to it through the site itself
(`/count`); the dashboard is only on port 8089 of the server.

The first time, open `http://<unraid-ip>:8089`, and create the site with your
email, a password and the domain `w4spd.com`. Don't forward that port or add it
to the proxy.

The database is in `/mnt/user/appdata/w4spd-stats`.

## Preview on your PC

The contact form only sends when running in Docker.

```powershell
python -m http.server 8000 --directory site
```

The screenshots in `site/img` come from HamSDR's simulator and a live ADS-B receiver.
