# w4spd.com

Website for W4SPD: static pages served by nginx in Docker, plus a small service
that emails the contact form.

```
site/                the website (edit these)
contact/             contact form mail service
.env.example         mail settings for the contact form
Dockerfile           nginx:stable-alpine + the site
nginx.conf           caching, security headers, 404
deploy.sh            build and run on Unraid
docker-compose.yml   alternative, for the Compose Manager plugin
```

## Put it on Unraid

1. Copy this folder to the server, for example to `\\TOWER\appdata\w4spd.com`
   (use your server's name).
2. In the Unraid web terminal:

   ```sh
   cd /mnt/user/appdata/w4spd.com
   sh deploy.sh
   ```

3. Open `http://<unraid-ip>:8088`.

If port 8088 is taken: `PORT=9000 sh deploy.sh`.

After editing the site, copy the files over again and re-run `sh deploy.sh`.

With the Compose Manager plugin you can use `docker compose up -d --build` instead.
Pick one method; both create containers called `w4spd-site` and `w4spd-contact`.

## Contact form

The form is emailed to you through Gmail. Your address and password stay in a
`.env` file on the server, never in the website or this repository.

1. In your Google Account, turn on 2-Step Verification, then create an app
   password at <https://myaccount.google.com/apppasswords>.
2. On the server, in this folder:

   ```sh
   cp .env.example .env
   nano .env          # fill in the three values, without quotes
   chmod 600 .env
   sh deploy.sh
   ```

3. Send yourself a test message from the site. If it doesn't arrive, run
   `docker logs w4spd-contact`.

## Preview on your PC

The contact form only sends when running in Docker.

```powershell
python -m http.server 8000 --directory site
```

The screenshots in `site/img` come from HamSDR's simulator and a live ADS-B receiver.
