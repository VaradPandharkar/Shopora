# Shopora – Full-Stack E-Commerce Web Application

A modern, responsive e-commerce platform built with React, Node.js, Express, and SQLite. Shopora provides a complete online shopping experience with product management, secure authentication, cart functionality, order processing, and an admin dashboard.

\<p align="center">   \<img src="[https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black](https://img.shields.io/badge/React-61DAFB?style=for-the-badge\&logo=react\&logoColor=black)" />   \<img src="[https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge\&logo=vite\&logoColor=white)" />   \<img src="[https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white](https://img.shields.io/badge/Node.js-339933?style=for-the-badge\&logo=node.js\&logoColor=white)" />   \<img src="[https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white](https://img.shields.io/badge/Express-000000?style=for-the-badge\&logo=express\&logoColor=white)" />   \<img src="[https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge\&logo=sqlite\&logoColor=white)" /> \</p>

## Features

- User registration, login and JWT authentication.
- Product browsing, search, filtering and sorting.
- Shopping cart and checkout system.
- Order history and cancellation.
- Admin dashboard for product, inventory and order management.
- Customer management and revenue overview.
- Responsive UI with product image galleries.
- Indian Rupee (₹) pricing and discount support.

## Tech Stack

- **Frontend:** React, Vite, JavaScript, CSS
- **Backend:** Node.js, Express.js
- **Database:** SQLite (`node:sqlite`)
- **Authentication:** JWT
- **API:** RESTful APIs

## Project Structure

```text
Shopora/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── validators/
│   │   └── db/
│   └── tests/
├── frontend/
│   ├── public/images/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── context/
│       ├── pages/
│       └── styles/
├── package.json
└── README.md
```

## Getting Started

**1. Clone the repository**

```bash
git clone https://github.com/VaradPandharkar/Shopora.git
cd Shopora
```

**2. Install dependencies**

```bash
npm run install:all
```

**3. Start the application**

```bash
npm run dev
```

- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend: [http://localhost:5000/api](http://localhost:5000/api)

**4. Build and test**

```bash
npm run build
npm test
```

## Default Admin Credentials

For local development:

- **Email:** `admin@shopora.com`
- **Password:** `Admin123!`

Change the default credentials and configure a secure `JWT_SECRET` before production deployment. Never upload environment files or secrets to GitHub.

## Author

**Varad Pandharkar**

- GitHub: [VaradPandharkar](https://github.com/VaradPandharkar)
- LinkedIn: linkedin.com/in/varad-pandharkar-560661370/

---

\<p align="center">
&#x20; Built with ❤️ using React, Node.js, Express & SQLite.
&#x20; \<br/>
&#x20; \<strong>Shopora – Shop Smart. Shop Simple.\</strong>
\</p>
