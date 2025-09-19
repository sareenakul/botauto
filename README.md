# Heavy Duty Truck Parts Store

A modern ecommerce application for selling heavy duty truck parts and accessories.

## Features

- 🚛 Product catalog with search and filtering
- 🛒 Shopping cart functionality
- 👤 User authentication and profiles
- 💳 Secure checkout process
- 📊 Admin panel for inventory management
- 📱 Responsive design for all devices

## Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Backend**: Node.js, Express, SQLite
- **Authentication**: JWT tokens
- **State Management**: React Context API

## Quick Start

1. Install dependencies:
   ```bash
   npm run install-all
   ```

2. Start development servers:
   ```bash
   npm run dev
   ```

3. Open your browser to `http://localhost:3000`

## Project Structure

```
├── client/          # React frontend
├── server/          # Node.js backend
├── package.json     # Root package.json
└── README.md
```

## API Endpoints

- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get product by ID
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/cart/add` - Add item to cart
- `GET /api/cart` - Get user's cart
- `POST /api/orders` - Create new order
