FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY db ./db
COPY prompts ./prompts
COPY opencode.json ./
USER node
CMD ["node", "src/cli.ts"]
