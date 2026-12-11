# Installing it

This page is for whoever puts the site on a server. Once it runs, the [admin guide](admin-guide.md) takes over.

You need a machine that stays on, with Docker and Docker Compose v2 (the `docker compose` command), and a way for your family to reach it from their phones: usually a domain name and a reverse proxy that adds HTTPS.

## Quick start with Docker

Make a folder for the site, such as `wishlist`, with this `compose.yaml` in it. The site's data goes in a `data` folder next to it, created on the first start.

```yaml
services:
  wishlist:
    image: ghcr.io/kelno/no-peeking:latest
    restart: unless-stopped
    ports:
      - '127.0.0.1:3000:80'
    volumes:
      - ./data:/data
    environment:
      ROOT_URL: https://wishlist.example.org/
      SITE_TITLE: Family Wishlists
```

Then, in that folder, start it:

```sh
docker compose up --detach
```

The site now answers on port 3000 of this machine, and only there.

## First visit

The first visitor gets a **Setup** page that creates the admin account, so do it before the site is on the internet. From your own computer, open a tunnel to the server:

```sh
ssh -L 3000:127.0.0.1:3000 your-server
```

then open `http://localhost:3000/` (followed by the path, if `ROOT_URL` has one), choose your username and password, and log in.

## Putting it online

Have your reverse proxy send `wishlist.example.org` to port 3000. With [Caddy](https://caddyserver.com/) on the same machine, which also gets the HTTPS certificate on its own, this is all of its config; add it, then reload Caddy:

```
wishlist.example.org {
    reverse_proxy 127.0.0.1:3000
}
```

If you skipped the tunnel, open the site's address right away: anyone on the internet could otherwise be the first visitor. If you get the login page instead of Setup, someone else got there first, so stop the site, empty `data`, and start again.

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

with `caddy_default` replaced by the network Caddy is on (`docker network ls` lists them). In Caddy's config, use `reverse_proxy wishlist:80` in place of `127.0.0.1:3000`, then reload Caddy. Without `ports`, the tunnel above doesn't reach the site, so do the first visit through its address.

</details>

<details>
<summary>Under a path instead of a domain</summary>

To serve the site at an address such as `https://example.org/gifts/`, set `ROOT_URL` to that address and have the proxy pass the path on unchanged. With Caddy, inside the `example.org` block, use `handle`, not `handle_path`, which would remove the path:

```
redir /gifts /gifts/
handle /gifts/* {
    reverse_proxy 127.0.0.1:3000
}
```

</details>

To move an existing site to a new address, change `ROOT_URL`, run `docker compose up --detach`, and update the proxy. Everyone gets logged out. To keep bookmarks and invitation links working, have the old address redirect to the new one. For a site that was at the root of `old.example.org`, the old block becomes:

```
old.example.org {
    redir https://example.org/gifts{uri} permanent
}
```

with your new address in place of `https://example.org/gifts`, without a final slash.

## Settings

Settings go in the `environment` part of `compose.yaml`. Write `"true"` and `"false"` with their quotes. After changing one, run `docker compose up --detach` again.

| Setting      | What it does                                                                                                                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ROOT_URL`   | The site's full address. Invitation and password links are built from it, so set it, or the admin gets links without the domain.                                                                                                                                         |
| `SITE_TITLE` | The name in the top bar and the browser tab. "No Peeking wishlists" by default.                                                                                                                                                                                          |
| `LANGUAGE`   | `en-us` (the default) or `fr-fr`; the other codes in the repository's `src/languages` work but are partly untranslated. Visitors get their browser's language when the site offers it, and this one otherwise. Each visitor can also pick one at the bottom of any page. |
| `PFP`        | `"false"` turns off profile pictures.                                                                                                                                                                                                                                    |

The site options, such as the login duration, are set by the admin on the site itself: see [Site options](admin-guide.md#site-options).

<details>
<summary>Less common settings</summary>

| Setting                                | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SHORT_TITLE`                          | The name under the icon when someone adds the site to their phone's home screen. "No Peeking" by default.                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `SINGLE_LIST`                          | `"true"` sends everyone to one admin's list, for a wedding or birthday registry. With several admins, it's the one whose username comes first alphabetically.                                                                                                                                                                                                                                                                                                                                                                                                     |
| `LISTS_PUBLIC`                         | `"true"` lets anyone with the address read the lists without logging in; reserving still needs an account. **But** without logging in, everyone sees who reserved what and the ideas others added, so a list's owner can see their own surprises by logging out.                                                                                                                                                                                                                                                                                                  |
| `GUEST_PASSWORD`                       | Lets visitors without an account read the lists, reserve gifts and add ideas, by adding `?pw=` and this password to the address of any page; their browser remembers it for a year. **But** anyone with the password, family included, sees who reserved what and the ideas others added, on their own list too. All guests count as one person, "a guest", so any guest can cancel another guest's reservation. Changing the password shuts the old one out. It turns `LISTS_PUBLIC` off. The password ends up in addresses and logs, so don't reuse a real one. |
| `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET` | Adds a "Sign in with Google" button. Register `ROOT_URL` followed by `auth/oidc/redirect` and by `auth/oidc/link/redirect` as redirect addresses with Google. For another provider, also set `OIDC_PROVIDER_NAME`, `OIDC_ISSUER`, `OIDC_AUTHORIZATION_URL`, `OIDC_TOKEN_URL` and `OIDC_USERINFO_URL`. People link their account from their profile.                                                                                                                                                                                                               |
| `OIDC_AUTO_CREATE_USER`                | `"true"` gives an account to anyone who signs in with the provider and has none here, so with Google, anyone with a Google account gets in.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `UPLOAD_PFP_MAX_SIZE`                  | The largest profile picture people may upload, in MB. 5 by default.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `UPDATE_CHECK`                         | `"true"` shows admins a notice when the version on No Peeking's GitHub main branch differs from this one.                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `UPDATE_GPD`                           | `"true"` lets the server update, every hour from npm, the library that reads shop pages, and restart itself.                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `TRUST_PROXY`                          | With the proxy on the host and Docker, the logs show Docker's address instead of visitors'. `172.16.0.0/12`, where Docker's networks usually are, fixes that.                                                                                                                                                                                                                                                                                                                                                                                                     |

</details>

## Your data

Everything the site keeps is in the `data` folder: lists, accounts, uploaded pictures, and the key that keeps people logged in.

**To back it up**, stop the site for the few seconds of the copy, and copy the folder, ideally to another machine. As a script that cron can run each night as root, since the container writes `data` as root:

```sh
#!/bin/sh
cd /path/to/wishlist || exit 1
mkdir -p /backups
docker compose stop
cp --archive data "/backups/wishlist-$(date +%F-%H%M)"
status=$?
docker compose start
exit $status
```

Then send `/backups` off the machine with whatever you already use, and delete old copies now and then.

**To restore**, on the same or a new machine: set up `compose.yaml` as above, put the saved folder in place as `data`, and only then start the site. If it started first with an empty `data`, stop it and replace the folder.

## Updating

Back up first, note the version you have, then get the new one:

```sh
docker image inspect --format '{{index .RepoDigests 0}}' ghcr.io/kelno/no-peeking:latest
docker compose pull
docker compose up --detach
```

If the new version misbehaves, go back to the one you noted, with the backup you took before updating, since a new version may convert the data in a way the old one can't read. What changed since the backup is lost. In `compose.yaml`, replace the `image` line's value with what the first command printed (`ghcr.io/kelno/no-peeking@sha256:…`), then:

```sh
docker compose stop
mv data data-broken
cp --archive /backups/wishlist-<the backup's date> data
docker compose up --detach
```

To take updates again later, put `ghcr.io/kelno/no-peeking:latest` back.

<details>
<summary>Building the image yourself</summary>

Get the repository into the site's folder as `app`, with `git clone https://github.com/kelno/no-peeking.git app`, and in `compose.yaml`, replace the `image` line with `build: ./app`. Start it with `docker compose up --detach --build`, and to update, run `git -C app pull` before that.

</details>

<details>
<summary>Without Docker</summary>

The site runs on Node.js 26 or later. Get the repository with `git clone https://github.com/kelno/no-peeking.git`, then in its folder, as the user that will run it:

```sh
npm ci
npm run build
npm start
```

`npm start` must run from that folder, which also holds the data, in `dbs`. The site answers on port 3000 (`PORT` changes it). Settings go in a `.env` file there, one `NAME=value` per line, and `HOST=127.0.0.1` keeps the site off the network for a reverse proxy on the same machine; without it, it listens on every network interface. To back it up, stop it and copy `dbs`.

</details>
