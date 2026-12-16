# Food Passport – Taste The World

> **Taste the World, One Bite at a Time.**

## Project Overview

Food Passport is an interactive full-stack web application designed to transform food discovery into an engaging cultural journey. The platform allows users to explore traditional dishes from different countries, discover their origins, learn about culinary traditions, and experience diverse cultures through food.

The application introduces a digital **Food Passport** that allows users to collect stamps by trying different dishes, track their culinary progress, complete food challenges, and unlock achievements as they explore new cuisines.

Rather than simply browsing food, users embark on a personalized journey around the world, one dish at a time.

**The idea:** turn the experience of discovering food into a journey of exploration. Every dish you try earns a stamp in your passport.

### Supported Cuisines

- **Asian Flavors:** Discover diverse dishes from Asian countries.
- **Italian Cuisine:** Explore authentic Italian recipes and traditional flavors.
- **Mexican Street Food:** Experience the rich and vibrant flavors of Mexican cuisine.
- **Egyptian Classics:** Discover traditional Egyptian dishes rooted in cultural heritage.

### Key Features

- **Food Exploration:** Browse a collection of international dishes with images, descriptions, and cultural information.
- **Search and Filtering:** Easily find dishes by name, country, and cuisine.
- **Dish Details:** Discover detailed information about each dish and its cultural background.
- **Digital Food Passport:** Collect food stamps and track your culinary journey.
- **Achievements:** Unlock achievements by exploring different cuisines and collecting stamps.
- **Food Challenges:** Participate in challenges that encourage users to discover new dishes.
- **User Authentication:** Create an account, log in, and access personalized features.
- **Dish Management:** Authorized administrators can add, update, and delete dishes.
- **User Feedback:** Share experiences and submit feedback.
- **Light and Dark Modes:** Enjoy a consistent interface in both appearance modes.
- **Responsive Design:** Support different screen sizes and devices.
- **Persistent Data Storage:** Store and retrieve application data using MongoDB.

### What Makes Food Passport Different?

Food Passport combines culinary exploration, cultural discovery, and gamification in a single platform. Instead of presenting food as a simple collection of dishes, the application transforms every new culinary experience into a milestone. Through digital stamps, achievements, and challenges, users are encouraged to discover unfamiliar cuisines and learn about cultures from around the world.

### Project Objective

The objective of this project is to develop a complete, interactive, and database-driven web application that combines an engaging user experience with practical full-stack development concepts, including RESTful APIs, database management, authentication, CRUD operations, and dynamic frontend integration.

---

## Team Members & Contributions

### Phase 1 — Frontend Development

| No. | Full Name | Student ID | Main Contribution |
|:---:|-----------|:----------:|-------------------|
| 1 | Maryam Khaled Gamal Hafez | 2401247367 | Header & Hero |
| 2 | Basmala Nagdy Hassan Zidan | 2401247713 | About & Categories |
| 3 | Ganna Ehab Hafez Mohamed | 2401241631 | Features & FAQ |
| 4 | Kholoud Mohamed Awad Abd Rabou | 2401241406 | Testimonials, Offerings & Footer |
| 5 | Rihan Mohamed Tahsin | 2401241897 | Explore Food |
| 6 | Shahd Assem Abdullah Ahmed | 2401242302 | Search & Filter |
| 7 | Merna Emad Abdel Mohsen | 2401244188 | Login & Sign Up |
| 8 | Maryam Mohamed Desouky Hassan | 2401247930 | Dish Details & Stamps |
| 9 | Joumana Mohamed Osman El Baz El Ashry | 2401244571 | My Food Passport |
| 10 | Marina Atta Lamai | 2401248789 | Challenges & Achievements |

### Phase 2 — Backend Development & Integration

| No. | Full Name | Student ID | Main Contribution |
|:---:|-----------|:----------:|-------------------|
| 1 | Maryam Mohamed Desouky Hassan | 2401247930 | Backend Setup & Database Models |
| 2 | Merna Emad Abdel Mohsen | 2401244188 | Data Migration & Read API |
| 3 | Basmala Nagdy Hassan Zidan | 2401247713 | Dish Management API |
| 4 | Ganna Ehab Hafez Mohamed | 2401241631 | Reviews System (Backend & Frontend) |
| 5 | Kholoud Mohamed Awad Abd Rabou | 2401241406 | Landing Page Integration |
| 6 | Rihan Mohamed Tahsin | 2401241897 | Explore Page & Search Integration |
| 7 | Shahd Assem Abdullah Ahmed | 2401242302 | Dish Details & Passport Integration |
| 8 | Maryam Khaled Gamal Hafez | 2401247367 | Manage Page & Add Dish |
| 9 | Joumana Mohamed Osman El Baz El Ashry | 2401244571 | Edit & Delete Dish Integration |
| 10 | Marina Atta Lamai | 2401248789 | Challenges Integration & Final Project Integration |

---

## Technology Stack

**Front-end**

- HTML5
- CSS3
- JavaScript (vanilla)
- Fetch API

**Back-end**

- Node.js
- Express.js

**Database**

- MongoDB (local or MongoDB Atlas)
- Mongoose

**Development Tools**

- Visual Studio Code
- Git & GitHub
- npm
- Nodemon

---

## Project Structure

```
food-passport/
├── .gitignore
├── README.md
├── screenshots/
├── backend/
│   ├── server.js          Express app and all API routes
│   ├── data.js            Dishes data used by the seed
│   ├── feedbackData.js    Feedback data used by the seed
│   ├── seed.js            Fills the database
│   ├── package.json
│   ├── .env.example
│   ├── models/            Dish, Feedback, Stamp, User, Passport
│   ├── middleware/        auth.js
│   └── utils/             validation and helper functions
└── frontend/              HTML, CSS, JS, images, icons
```

---

## How to Run

### 1. What to install

- [Node.js](https://nodejs.org/) 18 or newer
- [MongoDB](https://www.mongodb.com/try/download/community) running locally, **or** a MongoDB Atlas connection string

### 2. Environment variables

Create a `.env` file inside `backend/` by copying the example file (the `.env` file is **not** uploaded to GitHub):

```bash
cd backend
cp .env.example .env        # Windows: copy .env.example .env
```

| Variable | Description | Example |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `MONGODB_URI` | MongoDB connection string (local or Atlas) | `mongodb://127.0.0.1:27017/food-passport` |
| `ADMIN_EMAILS` | Comma-separated e-mails that become **admin** when they sign up | `admin@foodpassport.com` |
| `SESSION_SECRET` | Long random text used to sign the login cookie | `change-me-to-a-long-random-text` |

### 3. Install, seed, and start

```bash
cd backend
npm install
npm run seed
npm run dev
```

Open **http://localhost:3000**. The Express server also serves the front-end, so always use this address (not Live Server); otherwise the login cookie is not sent.

`npm start` runs the server without auto-reload.

### 4. What `npm run seed` does

- Adds the **25 dishes** (`data.js`) and the sample feedback entries (`feedbackData.js`).
- Safe to run many times: items that already exist are skipped, and edits made from the Manage page are never overwritten.
- Data is stored in MongoDB, so it stays after the server restarts.

### 5. Admin account (to test the Manage page)

1. Make sure `backend/.env` contains `ADMIN_EMAILS=admin@foodpassport.com`.
2. Start the server and open `http://localhost:3000/login.html`.
3. Choose **Sign Up** with the e-mail `admin@foodpassport.com`, any name, and a password of at least 6 characters with a letter and a number.
4. Open `http://localhost:3000/manage.html` to add, edit, and delete dishes.

The admin role is given only at sign-up and only to e-mails listed in `ADMIN_EMAILS`.

---

## Database (MongoDB Collections)

| Collection | Model | Role |
|------------|-------|------|
| `dishes` | `Dish` | **Main collection:** the dishes the app shows |
| `feedbacks` | `Feedback` | **Second collection:** created by visitors from the feedback form |
| `stamps` | `Stamp` | A dish a user tried (created from the dish page) |
| `users` | `User` | Accounts (passwords are stored only as hashes) |
| `passports` | `Passport` | One passport per user |

**Dish:** `name`*, `cuisine`*, `country`*, `description`*, `image`, `ingredients`, `category`, `spiceLevel`, `difficulty`, `vegetarian`, `prepTime`, `rating`

**Feedback:** `name`*, `email`*, `rating`*, `message`*, `category`

(\* = required)

---

## API Routes

> **Testing the API (Postman / Thunder Client):** the routes that change dishes (`POST`, `PUT`, `DELETE` on `/api/dishes`) are **admin only**, so without logging in they return `401 Login required`. To test them and get the `400` / `404` errors:
> 1. Sign up with the admin e-mail from `ADMIN_EMAILS` (see *Admin account* above), or send `POST /api/auth/login` with `{ "email": "admin@foodpassport.com", "password": "<your password>" }`.
> 2. Keep the `passport_session` cookie (Postman does this automatically) and send the request again.
>
> All `GET` routes for dishes and feedback, and `POST /api/feedback`, are public and need no login.

All responses are JSON:

```json
{ "success": true, "count": 25, "data": [ ... ] }
{ "success": false, "message": "Dish not found" }
```

Status codes: `200` OK, `201` created, `400` missing/invalid data or invalid id, `401` not logged in, `403` not allowed, `404` not found, `409` already exists, `429` too many login attempts.

### Dishes (main collection)

| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| GET | `/api/dishes` | Public | Get all dishes, with filters (see below) |
| GET | `/api/dishes/filters` | Public | Available cuisines, categories, countries, spice levels, and difficulties (for dropdowns) |
| GET | `/api/dishes/:id` | Public | Get one dish (400 invalid id, 404 not found) |
| POST | `/api/dishes` | Admin | Add a dish (400 missing/invalid data) |
| PUT | `/api/dishes/:id` | Admin | Edit a dish (400 invalid id/data, 404 not found) |
| DELETE | `/api/dishes/:id` | Admin | Delete a dish and its stamps (400 invalid id, 404 not found) |

Query parameters of `GET /api/dishes` (can be combined):

| Parameter | Example | Meaning |
|-----------|---------|---------|
| `search` | `?search=koshary` | Name contains the text |
| `cuisine` | `?cuisine=egyptian` | Filter by cuisine (`egyptian,italian` means either) |
| `country`, `category`, `spiceLevel`, `difficulty` | `?country=Japan` | Same behaviour as `cuisine` |
| `vegetarian` | `?vegetarian=true` | Boolean filter |
| `exclude` | `?exclude=<dishId>` | Leave one dish out (related dishes) |
| `limit` | `?limit=4` | Maximum number of results (1–100) |
| `sort` | `?sort=-rating` | `name`, `-name`, `rating`, `-rating`, `prepTime`, `-prepTime`, `newest` |

### Feedback (second collection)

| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| GET | `/api/feedback` | Public | Get all feedback, newest first. Optional `?category=`, `?rating=`, `?limit=` |
| POST | `/api/feedback` | Public | Create feedback. Body: `{ name, email, rating, message, category? }` (400 missing/invalid data) |

### Authentication

| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | `/api/auth/signup` | Public | Create an account and log in. Body: `{ name, email, password }` (409 e-mail already used) |
| POST | `/api/auth/login` | Public | Log in. Body: `{ email, password }` (401 wrong credentials, 429 too many attempts) |
| POST | `/api/auth/logout` | Public | Log out |
| GET | `/api/auth/me` | Logged in | Get the current user (401 not logged in) |

### Stamps

| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | `/api/stamps` | Logged in | Collect a stamp. Body: `{ dishId, rating, notes?, wouldTryAgain?, date? }` (404 dish not found, 409 already collected) |
| GET | `/api/stamps/me` | Logged in | Get the current user's stamps. Optional `?dishId=` |
| GET | `/api/stamps` | Admin | Get every stamp. Optional `?userId=` and `?dishId=` |

### Passport

| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| GET | `/api/passport` | Logged in | Get my passport (404 if none yet) |
| POST | `/api/passport` | Logged in | Create my passport. Body (optional): `{ homeCountry, bio }` (409 if it already exists) |
| PUT | `/api/passport` | Logged in | Edit my passport. Body: `{ homeCountry?, bio? }` |
| GET | `/api/passport/:id` | Owner or admin | Get one passport (400 invalid id, 403 not yours, 404 not found) |

---

## Screenshots

### Landing Page — Hero

| Light | Dark |
|-------|------|
| ![Landing Page — Hero light](screenshots/landing-hero-light.jpg) | ![Landing Page — Hero dark](screenshots/landing-hero-dark.jpg) |

### Landing Page — Featured Dishes (loaded from the API)

| Light | Dark |
|-------|------|
| ![Landing Page — Featured Dishes (loaded from the API) light](screenshots/landing-dishes-light.jpg) | ![Landing Page — Featured Dishes (loaded from the API) dark](screenshots/landing-dishes-dark.jpg) |

### Landing Page — Cuisines Carousel

| Light | Dark |
|-------|------|
| ![Landing Page — Cuisines Carousel light](screenshots/landing-cuisines-light.jpg) | ![Landing Page — Cuisines Carousel dark](screenshots/landing-cuisines-dark.jpg) |

### Landing Page — Destinations

| Light | Dark |
|-------|------|
| ![Landing Page — Destinations light](screenshots/landing-destinations-light.jpg) | ![Landing Page — Destinations dark](screenshots/landing-destinations-dark.jpg) |

### Landing Page — Services

| Light | Dark |
|-------|------|
| ![Landing Page — Services light](screenshots/landing-services-light.jpg) | ![Landing Page — Services dark](screenshots/landing-services-dark.jpg) |

### Landing Page — About Us

| Light | Dark |
|-------|------|
| ![Landing Page — About Us light](screenshots/landing-about-light.jpg) | ![Landing Page — About Us dark](screenshots/landing-about-dark.jpg) |

### Landing Page — Why Choose Us (FAQ)

| Light | Dark |
|-------|------|
| ![Landing Page — Why Choose Us (FAQ) light](screenshots/landing-faq-light.jpg) | ![Landing Page — Why Choose Us (FAQ) dark](screenshots/landing-faq-dark.jpg) |

### Landing Page — Footer

| Light | Dark |
|-------|------|
| ![Landing Page — Footer light](screenshots/landing-footer-light.jpg) | ![Landing Page — Footer dark](screenshots/landing-footer-dark.jpg) |

### Explore Dishes (search and filters)

| Light | Dark |
|-------|------|
| ![Explore Dishes (search and filters) light](screenshots/explore-light.jpg) | ![Explore Dishes (search and filters) dark](screenshots/explore-dark.jpg) |

### Dish Details (Dark)

| Dish page | Collect your stamp |
|-----------|--------------------|
| ![Dish details dark](screenshots/dish-details-dark.jpg) | ![Collect stamp dark](screenshots/dish-stamp-dark.jpg) |

### My Passport (Light)

![My Passport light](screenshots/passport-light.jpg)

### Challenges & Achievements (Light)

![Challenges & Achievements light](screenshots/challenges-light.jpg)

### Feedback (Dark)

![Feedback dark](screenshots/feedback-dark.jpg)

### Login & Sign Up

| Sign Up (Light) | Login (Dark) |
|-----------------|--------------|
| ![Sign up light](screenshots/signup-light.jpg) | ![Login dark](screenshots/login-dark.jpg) |

---

**Food Passport – A World of Flavors. A Journey Without Borders.**
