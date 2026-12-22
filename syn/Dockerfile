# syntax=docker/dockerfile:1
# Syn: Authelia with its own portal styling. Only the binary differs from the
# official image of the same version.
ARG AUTHELIA_VERSION=4.39.28

ARG WEB_DIR=web-vue

FROM node:24-bookworm AS web
ARG WEB_DIR
WORKDIR /src/${WEB_DIR}
RUN npm install --global pnpm@12
COPY ${WEB_DIR}/package.json ${WEB_DIR}/pnpm-lock.yaml ${WEB_DIR}/pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY ${WEB_DIR} ./
# The routes the tests check the portal's calls against.
COPY internal/server/handlers.go /src/internal/server/
COPY internal/oidc/const.go /src/internal/oidc/
# The portal is the way into everything else: no image without its tests.
RUN pnpm test && pnpm build

FROM golang:1.27.1-bookworm AS build
ARG AUTHELIA_VERSION
ARG SWAGGER_UI_VERSION=5.33.0
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY cmd ./cmd
COPY internal ./internal
COPY experimental ./experiment[a]l
COPY --from=web /src/internal/server/public_html ./internal/server/public_html
COPY api ./internal/server/public_html/api
RUN curl -fsSL "https://github.com/swagger-api/swagger-ui/archive/v${SWAGGER_UI_VERSION}.tar.gz" \
    | tar -xz -C internal/server/public_html/api --exclude=index.html --exclude='*.map' --exclude='*-es-*' \
        --strip-components=2 "swagger-ui-${SWAGGER_UI_VERSION}/dist"
RUN CGO_ENABLED=1 CGO_CPPFLAGS="-D_FORTIFY_SOURCE=2 -fstack-protector-strong" CGO_LDFLAGS="-Wl,-z,relro,-z,now" \
    go build -buildmode=pie -trimpath -o /authelia -ldflags "-linkmode=external -s -w \
      -X github.com/authelia/authelia/v4/internal/utils.BuildTag=v${AUTHELIA_VERSION} \
      -X 'github.com/authelia/authelia/v4/internal/utils.BuildState=tagged clean' \
      -X github.com/authelia/authelia/v4/internal/utils.BuildExtra=syn" ./cmd/authelia/

FROM authelia/authelia:${AUTHELIA_VERSION}
COPY --from=build /authelia /app/authelia
