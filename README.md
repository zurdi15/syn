<p align="center">
  <img src="syn/logo.svg" width="96" alt="Syn logo" />
</p>

<h1 align="center">Syn</h1>

<p align="center">
  Speak, friend, and enter.
</p>

<p align="center">
  <a href="https://github.com/zurdi15/syn/actions/workflows/syn.yml"><img src="https://github.com/zurdi15/syn/actions/workflows/syn.yml/badge.svg" alt="Image" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue" alt="License" /></a>
</p>

Syn is [Authelia](https://github.com/authelia/authelia) with its own portal: the single sign-on door in front of the other apps. Only the web portal differs. Authentication logic, configuration and database are upstream's, so Authelia's [documentation](https://www.authelia.com/) applies as it is. The name is the Norse goddess who guards the door of the hall.

This is an unofficial fork, not affiliated with or endorsed by the Authelia project.

## Features

- **Its own look** — the portal drawn with the same palette and type as the rest of the apps, in light and dark.
- **Everything Authelia does** — OpenID Connect provider, passkeys, two-factor and access rules, unchanged.
- **A small diff** — `web/src/themes/syn.css` (palette), `web/src/components/SynCard.tsx` (the card every screen is drawn in), layouts, first-factor form, inputs, buttons, favicon, tab titles and one translation key.

## Screenshots

<table align="center">
  <tr>
    <td align="center" width="50%"><img src="syn/readme/portal-dark.png" alt="Sign-in portal in dark mode" /><br /><sub>Dark</sub></td>
    <td align="center" width="50%"><img src="syn/readme/portal-light.png" alt="Sign-in portal in light mode" /><br /><sub>Light</sub></td>
  </tr>
</table>

## Quick start

Use it wherever you would use the official image of the same version:

```yaml
services:
  syn:
    image: ghcr.io/zurdi15/syn:syn-4.39.28-2
    ports: ["9091:9091"]
    volumes: ["./config:/config"]
    restart: unless-stopped
```

## Configuration

Identical to [Authelia's](https://www.authelia.com/configuration/prologue/introduction/). Set `theme: auto` to follow the system's light or dark scheme.

## Development

The portal lives in `web/`: `pnpm install`, then `pnpm test`. `syn/Dockerfile` builds it on top of the official image.

### Updating to a new Authelia release

```sh
git fetch upstream tag vX.Y.Z
git rebase --onto vX.Y.Z <previous upstream tag> syn
```

Set `AUTHELIA_VERSION` in `syn/Dockerfile` (and the Go and Swagger UI versions if upstream moved them), run the tests, then push a `syn-X.Y.Z-1` tag. The workflow publishes `ghcr.io/zurdi15/syn:syn-X.Y.Z-1`.

## License

Apache-2.0, like Authelia — see [LICENSE](LICENSE).
