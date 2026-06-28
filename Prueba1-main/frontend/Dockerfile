FROM node:18-alpine

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm install

# The rest of the files are handled by volume mounting in dev mode
# For a production build, we would COPY . . and run build steps.

CMD ["npm", "run", "dev"]
