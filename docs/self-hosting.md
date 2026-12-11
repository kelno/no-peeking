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
    name: caddy_default
```

with `caddy_default` replaced by the network Caddy is on (`docker network ls` lists them). In Caddy's config, use `reverse_proxy wishlist:80` in place of `127.0.0.1:3000`, here and under a path below, then reload Caddy.

</details>

## First visit

Open the site's address as soon as it answers: the first visitor gets a **Setup** page that creates the admin account, and anyone on the internet could be that visitor. Choose your username and password there, then log in. If someone else got there first, stop the site, empty `data`, and start again.

## Settings

Settings go in the `environment` part of `compose.yaml`. After changing one, run `docker compose up --detach` again.

| Setting | What it does |
|---|---|
| `ROOT_URL` | The site's full address. Invitation and password links are built from it, so set it, or the admin gets links without the domain. |
| `SITE_TITLE` | The name in the top bar and the browser tab. "Christmas Community" by default. |
| `LANGUAGE` | `en-us` (the default) or `fr-fr`; other codes in `src/languages` work but are partly untranslated. Visitors get their browser's language when the site offers it, and this one otherwise. Each visitor can also pick one at the bottom of any page. |
| `PFP` | `"false"` turns off profile pictures. Keep the quotes, here and for the other `"true"` and `"false"` values. |

The site options, such as the login duration, are set by the admin on the site itself: see [Site options](admin-guide.md#site-options).

<details>
<summary>Less common settings</summary>

| Setting | What it does |
|---|---|
| `SHORT_TITLE` | The name under the icon when someone adds the site to their phone's home screen. "Christmas" by default. |
| `SINGLE_LIST` | `"true"` sends everyone to the admin's list, for a wedding or birthday registry. Keep a single admin with it. |
| `LISTS_PUBLIC` | `"true"` lets anyone with the address read the lists without logging in. Reserving still needs an account. Visitors without an account see who reserved what, so a list's owner can too, by logging out. |
| `GUEST_PASSWORD` | Lets visitors without an account read the lists and reserve gifts, by adding `?pw=` and this password to the address of any page; their browser then remembers it. All guests count as one person, "a guest". It turns `LISTS_PUBLIC` off. As with `LISTS_PUBLIC`, guests see who reserved what. The password ends up in addresses and logs, so don't reuse a real one. |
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

Moving an existing site to a new domain logs everyone out. To keep bookmarks and invitation links working, have the old address redirect to the new one, for example `redir https://example.org/gifts{uri} permanent` in the old site's Caddy block.

## Your data

Everything the site keeps is in the `data` folder: lists, accounts, uploaded pictures, and the key that keeps people logged in. The container writes it as root.

**To back it up**, stop the site for the few seconds of the copy, and copy the folder, ideally to another machine. As a script that cron can run each night as root:

```sh
#!/bin/sh
cd /path/to/wishlist || exit 1
docker compose stop
cp --archive data "/backups/wishlist-$(date +%F-%H%M)"
docker compose start
```

Then send `/backups` off the machine with whatever you already use, and delete old copies now and then.

**To restore**, on the same or a new machine: set up `app` and `compose.yaml` as above, put the saved folder in place as `data`, and only then start the site. If it started first with an empty `data`, stop it and replace the folder.

## Updating

Back up first, then get the new version and rebuild:

```sh
git -C app pull
docker compose up --detach --build
```

Your data stays in `data`.

## Without Docker

The site runs on Node.js 24. In the repository's folder, as the user that will run it:

```sh
npm install
npm run build
npm start
```

`npm start` must run from that folder, which also holds the data, in `dbs`. The site answers on port 3000 (`PORT` changes it). Settings go in a `.env` file there, one `NAME=value` per line, and `HOST=127.0.0.1` keeps the site off the network for a reverse proxy on the same machine; without it, it listens on every network interface. To back it up, stop it and copy `dbs`.
