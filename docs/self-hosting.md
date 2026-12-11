# Installing it

This page is for whoever puts the site on a server. Once it runs, the [admin guide](admin-guide.md) takes over.

You need a machine that stays on, with Docker, and a way for your family to reach it from their phones: usually a domain name and a reverse proxy that adds HTTPS.

## Quick start with Docker

There is no published image of this fork, so you build it from this repository. Make a folder for the site, get the repository into it as `app`, and create `compose.yaml` next to it:

```
wishlist/
├── app/            this repository
├── compose.yaml
└── data/           created on the first start
```

```sh
git clone <this repository's address> app
```

```yaml
services:
  wishlist:
    build: ./app
    restart: unless-stopped
    ports:
      - "127.0.0.1:3000:80"
    volumes:
      - ./data:/data
    environment:
      ROOT_URL: https://wishlist.example.org/
      SITE_TITLE: Family Wishlists
```

Then, in the `wishlist` folder, build and start it:

```sh
docker compose up --detach --build
```

The site now answers on port 3000 of this machine, and your reverse proxy sends `wishlist.example.org` there. With [Caddy](https://caddyserver.com/) on the same machine, which also gets the HTTPS certificate on its own, that is all of its config:

```
wishlist.example.org {
    reverse_proxy 127.0.0.1:3000
}
```

<details>
<summary>When Caddy runs in Docker too</summary>

Inside Caddy's container, `127.0.0.1` is Caddy itself. Put both on a shared network instead, and point Caddy at the service's name. In `compose.yaml`, drop `ports` and add:

```yaml
services:
  wishlist:
    # … as above, without ports
    networks: [caddy]

networks:
  caddy:
    external: true
```

with `caddy` being the network Caddy's own compose project is on. Caddy's config is then `reverse_proxy wishlist:80`.

</details>

## First visit

Open the site's address right away, before telling anyone about it: the first visitor gets a **Setup** page that creates the admin account. Choose your username and password there, then log in. From there, the [admin guide](admin-guide.md) explains how to invite everyone.

## Settings

Settings go in the `environment` part of `compose.yaml`. After changing one, run `docker compose up --detach` again.

| Setting | What it does |
|---|---|
| `ROOT_URL` | The site's full address. Invitation and password links are built from it, so set it, or the admin gets links without the domain. |
| `SITE_TITLE` | The name in the top bar and the browser tab. "Christmas Community" by default. |
| `SHORT_TITLE` | The name under the icon when someone adds the site to their phone's home screen. "Christmas" by default. |
| `LANGUAGE` | `en-us` (the default) or `fr-fr`. Visitors get their browser's language when the site offers it, and this one otherwise. Each visitor can also pick one at the bottom of any page. |
| `PFP` | `"false"` turns off profile pictures. |

The site options, such as the login duration, are set by the admin on the site itself: see [Site options](admin-guide.md#site-options).

<details>
<summary>Less common settings</summary>

| Setting | What it does |
|---|---|
| `SINGLE_LIST` | `"true"` turns the site into one list, the admin's, for a wedding or birthday registry. |
| `LISTS_PUBLIC` | `"true"` lets anyone with the address read the lists without logging in. Reserving still needs an account. |
| `GUEST_PASSWORD` | Lets visitors without an account read the lists and reserve gifts, by adding `?pw=` and this password to the address of any page. Their reservations show as "a guest". It turns `LISTS_PUBLIC` off. The password ends up in addresses and logs, so don't reuse a real one. |
| `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET` | Adds a "Sign in with Google" button. Register `ROOT_URL` followed by `auth/oidc/redirect` and by `auth/oidc/link/redirect` as redirect addresses with Google. For another provider, also set `OIDC_PROVIDER_NAME`, `OIDC_ISSUER`, `OIDC_AUTHORIZATION_URL`, `OIDC_TOKEN_URL` and `OIDC_USERINFO_URL`. People link their account from their profile. |
| `UPLOAD_PFP_MAX_SIZE` | The largest profile picture people may upload, in MB. 5 by default. |
| `UPDATE_CHECK` | `"true"` shows admins a notice when the original Christmas Community has a newer version, checked on GitHub every hour. This fork doesn't follow its releases one by one, so it's off by default. |
| `UPDATE_GPD` | `"true"` lets the server update, every hour from npm, the library that reads shop pages, and restart itself. Off by default. |

</details>

## Under a path instead of a domain

To serve the site at an address such as `https://example.org/gifts/`, set `ROOT_URL` to that address and have the proxy pass the path on unchanged. With Caddy, inside the `example.org` block, use `handle`, not `handle_path`, which would remove the path:

```
redir /gifts /gifts/
handle /gifts/* {
    reverse_proxy 127.0.0.1:3000
}
```

Moving an existing site to a new address logs everyone out, and invitation links already sent stop working.

## Your data

Everything the site keeps is in the `data` folder: lists, accounts, uploaded pictures, and the key that keeps people logged in. The container writes it as root.

**To back it up**, stop the site for the few seconds of the copy, then copy the folder somewhere else, ideally on another machine. For example, as a nightly cron job of root's:

```sh
cd /path/to/wishlist && docker compose stop && cp --archive data "/backups/wishlist-$(date +%F)"; docker compose start
```

**To restore**, on the same or a new machine: set up `app` and `compose.yaml` as above, put the saved folder in place as `data`, and only then start the site. If it started first with an empty `data`, stop it and replace the folder.

## Updating

Back up first, then get the new version and rebuild:

```sh
git -C app pull
docker compose up --detach --build
```

Your data stays in `data`.

## Without Docker

The site runs on Node.js 24. In the repository's folder:

```sh
npm install
npm run build
HOST=127.0.0.1 PORT=3000 ROOT_URL=https://wishlist.example.org/ npm start
```

`npm start` must run from the repository's folder. The data then lives in its `dbs` folder. Without `HOST`, the site listens on every network interface.

<details>
<summary>A systemd service</summary>

```ini
[Unit]
Description=Family wishlists
After=network.target

[Service]
WorkingDirectory=/opt/wishlist
ExecStart=/usr/bin/npm start
Environment=HOST=127.0.0.1 PORT=3000 ROOT_URL=https://wishlist.example.org/
Restart=on-failure
User=wishlist

[Install]
WantedBy=multi-user.target
```

</details>
