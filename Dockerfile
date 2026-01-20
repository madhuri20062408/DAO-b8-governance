FROM node:20

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

# Default command is just to keep container alive or be overridden
CMD ["npm", "test"]
