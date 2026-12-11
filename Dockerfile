FROM node:24.22.1-alpine

RUN apk --no-cache add curl

ENV PORT=80
# Fork: node-jq, used only by the release script, downloads jq at install, which can stall a build for good
ENV NODE_JQ_SKIP_INSTALL_BINARY=true
ENV DB_PREFIX=/data/dbs/
ENV DB_LOG_FILE=/dev/null

ENV SECRET_DIRNAME=/data

WORKDIR /usr/src/app

COPY . .
RUN npm install --silent && \
    npm run build && \
    rm -rf node_modules && \
    npm install --production --silent && \
    npm cache clean --force && \
    mkdir -p /data/dbs

# Fork: error pages without stack traces; set here, after the build, which needs the development dependencies
ENV NODE_ENV=production

EXPOSE 80

CMD ["./Dockerstart.sh"]
