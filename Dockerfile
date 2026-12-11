# The image is built for each platform without emulation: the first stage runs on the build machine's own platform and
# its output is the same JavaScript for every platform, since leveldown and bcrypt, the native modules, ship prebuilt
# binaries for each. The last stage only copies, so it needs no emulation to build for another platform.
# The same image as CI's NODE_IMAGE (.github/workflows/ci.yml), which passes it in. Pinned by digest, so that a rebuild of
# the same commit starts from the same Node and Alpine
ARG NODE_IMAGE=node:26.15.0-alpine@sha256:86e5f875d14818ce8131f24a3e8936c20694140045b8f03b645e60534852424e

FROM --platform=$BUILDPLATFORM ${NODE_IMAGE} AS build
WORKDIR /usr/src/app
COPY package.json package-lock.json ./
# leveldown's install script only looks for its prebuilt binary, which it finds again when it loads
RUN npm ci --ignore-scripts
COPY tsconfig.json ./
COPY scripts ./scripts
COPY src ./src
RUN npm run build && npm prune --omit=dev --ignore-scripts

FROM ${NODE_IMAGE}

ENV PORT=80
ENV DB_PREFIX=/data/dbs/
ENV SECRET_DIRNAME=/data
# Error pages without stack traces
ENV NODE_ENV=production

# WORKDIR creates the directory, where a RUN would need emulation
WORKDIR /data/dbs
WORKDIR /usr/src/app

COPY package.json ./
COPY --chmod=755 Dockerstart.sh ./
COPY --from=build /usr/src/app/node_modules ./node_modules
COPY --from=build /usr/src/app/built ./built
# The views, the browser's files and the default profile pictures, read from src at run time
COPY src ./src

EXPOSE 80

CMD ["./Dockerstart.sh"]
