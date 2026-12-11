# Syn

[Authelia](https://github.com/authelia/authelia) with its own portal styling. Only the web
portal differs: authentication logic, configuration and database are upstream's.

## What changes

- `web/src/themes/syn.css`: the palette, light and dark.
- `web/src/components/SynCard.tsx`: the card every portal screen is drawn in.
- Layouts, first-factor form, inputs, buttons, favicon, tab titles and one translation key.
- Upstream's GitHub workflows are replaced by `.github/workflows/syn.yml`.

## Updating to a new Authelia release

```sh
git fetch upstream tag vX.Y.Z
git rebase --onto vX.Y.Z <previous upstream tag> syn
```

Set `AUTHELIA_VERSION` in `syn/Dockerfile` (and the Go and Swagger UI versions if upstream
moved them), run `pnpm test` in `web/`, then push a `syn-X.Y.Z-1` tag. The workflow publishes
`ghcr.io/zurdi15/syn:syn-X.Y.Z-1`.
