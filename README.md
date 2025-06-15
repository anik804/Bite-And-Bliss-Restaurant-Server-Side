# Bite and Bliss Server Side

## Purpose
This project is the backend server for the "Bite and Bliss" restaurant management site. It provides RESTful API endpoints to manage restaurant menu items, handle purchases, and serve gallery images. The server implements JWT-based authentication and connects to a MongoDB database to store and retrieve data.

## Live URL
This project is deployed on Vercel as a serverless Node.js backend.

Live URL: [https://bite-and-bliss-server-side.vercel.app/](https://bite-and-bliss-server-side.vercel.app/)

## Key Features
- JWT authentication with token verification middleware
- MongoDB integration with collections for menu, purchases, and gallery images
- CRUD operations for restaurant menu items
- Purchase management with validation and quantity updates
- Gallery endpoints for environment, food, seafood, and drinks images
- Endpoints to get top purchased foods and purchase counts
- Middleware for logging requests and handling CORS

## npm Packages Used
- express
- cors
- dotenv
- jsonwebtoken
- cookie-parser
- mongodb

## Running the Project Locally
1. Install dependencies:
   ```
   npm install
   ```
2. Create a `.env` file with the following variables:
   ```
   DB_USER=your_mongodb_username
   DB_PASS=your_mongodb_password
   JWT_ACCESS_SECRET=your_jwt_secret
   ```
3. Start the server:
   ```
   nodemon index.js
   ```
4. The server will run on port 3000 by default.
