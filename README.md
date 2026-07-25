# 🛒 ShopMart — Multi-Vendor E-Commerce Marketplace

A full-stack, production-ready Multi-Vendor E-Commerce platform built with the **MERN Stack** (MongoDB Atlas, Express.js, React.js + Vite, Node.js). Features role-based access control for Admins, Salespersons (Vendors), and Customers, real-time analytics, Cloudinary media management, and Razorpay payment integration.

---

## 📸 Screenshots

| Admin Dashboard | Product Showcase | Analytics & Reports |
| :---: | :---: | :---: |
| ![Admin Dashboard](docs/screenshots/dashboard.png) | ![Product Showcase](docs/screenshots/product-page.png) | ![Analytics & Reports](docs/screenshots/analytics.png) |

---

## 🛠️ Tech Stack Used

### **Frontend**
- **Framework**: React 18 (Vite)
- **Styling**: Custom CSS / Modern Glassmorphism & Responsive UI
- **State Management**: Redux Toolkit & React Context API
- **Routing**: React Router DOM v6
- **HTTP Client**: Axios with interceptors
- **Icons & UI**: Lucide React / React Icons

### **Backend**
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB Atlas (Mongoose ODM)
- **Authentication**: JWT (JSON Web Tokens) & HTTP-Only Cookies
- **File Uploads**: Cloudinary API with Multer
- **Payment Gateway**: Razorpay (Test Mode Integration)
- **Security**: Helmet, CORS, Express Rate Limit, Input Sanitization

### **Deployment**
- **Frontend Hosting**: [Vercel](https://vercel.app)
- **Backend Hosting**: [Render](https://render.com)
- **Database**: [MongoDB Atlas Cloud](https://mongodb.com/atlas)

---

## 🔑 Test Credentials (Role-Based Access)

Use these pre-configured test accounts to test different roles across the application:

| Role | Email | Password | Allowed Capabilities |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@gmail.com` | `Spatel@1234#` | Full platform control, approve/reject products, manage categories, user management, global sales analytics. |
| **Salesperson (Vendor)** | `spatel04112003@gmail.com` | `Spatel@1234#` | Manage own store products, track store revenue & orders, view product sales reports. |
| **Customer** | `sumit411patel@gmail.com` | `Spatel@1234#` | Browse catalog, add to cart & wishlist, checkout via Razorpay, write reviews, track orders. |

---

## ⚙️ Local Setup Instructions

### Prerequisites
- Node.js (v18.x or later)
- Git
- MongoDB Atlas Account or Local MongoDB

### 1️⃣ Clone the Repository
```bash
git clone https://github.com/sumit411patel/E-commerce.git
cd E-commerce
```

### 2️⃣ Backend Setup
```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Configure Environment Variables
cp .env.example .env
```

Fill in your `.env` file inside `backend/`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_jwt_secret_key_at_least_32_chars
JWT_EXPIRES_IN=7d
JWT_COOKIE_EXPIRES_IN=7
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
FRONTEND_URL=http://localhost:5173
```

Start the backend development server:
```bash
npm run dev
# Backend runs on http://localhost:5000
```

### 3️⃣ Frontend Setup
Open a new terminal window:
```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Configure Environment Variables
# Create a .env file inside frontend/
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:
```bash
npm run dev
# Frontend runs on http://localhost:5173
```

---

## 🚀 Cloud Deployment Guide

### **Deploying Backend to Render**
1. Create a **Web Service** on [Render](https://render.com).
2. Connect your GitHub repository.
3. Set **Root Directory**: `backend`
4. Set **Build Command**: `npm install`
5. Set **Start Command**: `node server.js`
6. Add environment variables (`MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_*`, `FRONTEND_URL`, etc.).

### **Deploying Frontend to Vercel**
1. Import project to [Vercel](https://vercel.com).
2. Set **Root Directory**: `frontend`
3. Framework Preset: `Vite`
4. Environment Variables: Set `VITE_API_URL` to your Render API URL (e.g. `https://your-api.onrender.com/api`).
5. Deploy!

---

## 📄 License

This project is licensed under the **MIT License**.
