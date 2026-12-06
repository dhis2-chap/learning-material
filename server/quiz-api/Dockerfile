FROM node:24-alpine
WORKDIR /app
COPY package.json app.ts main.ts names.ts progress.ts ./
ENV PORT=8787 DB_PATH=/data/answers.db NODE_ENV=production
RUN mkdir /data && chown node:node /data
VOLUME /data
EXPOSE 8787
USER node
CMD ["node", "--disable-warning=ExperimentalWarning", "main.ts"]
