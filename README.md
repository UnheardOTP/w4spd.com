# w4spd.com

Static site for W4SPD, served by nginx in Docker.

```
site/                the website (edit these)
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
Pick one method; both create a container called `w4spd-site`.

## Filling in the blanks

Anything with `class="todo"` in `site/index.html` is waiting for your words.
Remove the class once it's written.

## Preview on your PC

```powershell
python -m http.server 8000 --directory site
```

The screenshots in `site/img` come from HamSDR's simulator and ADS-B Kiosk's demo mode.
