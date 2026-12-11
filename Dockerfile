FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY server ./server
COPY public ./public

ARG GIT_BRANCH=unknown
ARG GIT_COMMIT=unknown
RUN printf '{\n  "branch": "%s",\n  "commit": "%s",\n  "short": "%s"\n}\n' \
  "$GIT_BRANCH" \
  "$GIT_COMMIT" \
  "$(printf '%s' "$GIT_COMMIT" | cut -c1-7)" \
  > /app/public/build-info.json \
  && printf 'GIT_BRANCH=%s\nGIT_COMMIT=%s\n' "$GIT_BRANCH" "$GIT_COMMIT" > /app/build-info.env

ENV NODE_ENV=production
ENV PORT=3000
ENV HTTPS_PORT=3443
ENV GIT_BRANCH=$GIT_BRANCH
ENV GIT_COMMIT=$GIT_COMMIT

EXPOSE 3000 3443

VOLUME ["/app/data", "/app/.certs"]

CMD ["node", "server/index.js"]
