FROM node:24-bookworm-slim
WORKDIR /lab
COPY . .
RUN npm ci && npm run build
ENV CONTAINER_LAB=1
USER node
CMD ["npm","start"]
