# Multi Vendor E-Commerce Marketplace

A full-stack, production-ready Multi Vendor E-Commerce Marketplace built with the MERN stack.

## Tech Stack

**Frontend:** React.js (Vite), Tailwind CSS, Redux Toolkit, React Router DOM, Axios  
**Backend:** Node.js, Express.js, MongoDB, Mongoose, JWT  
**Media:** Cloudinary  
**Payments:** Razorpay (Test Mode)

## Roles

- **Admin** — Full platform control
- **Sales Person (Vendor)** — Manages own products & orders
- **Customer** — Browses, purchases, and reviews products

## Features

- JWT-based Role Authentication
- Multi-vendor product management
- Category hierarchy (Admin-only)
- Cloudinary image uploads
- Razorpay payment integration
- Order tracking & status management
- Wishlist & Cart
- Product reviews & ratings
- Admin / Vendor / Customer dashboards
- Search, filter, sort, and pagination

## Project Structure

```
e-commerce_project/
├── backend/          → Express.js REST API
└── frontend/         → React + Vite SPA
```

## Getting Started

### Backend

```bash
cd backend
npm install
cp .env.example .env   # fill in your credentials
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Environment Variables

See `.env.example` for required variables.

## License

MIT
