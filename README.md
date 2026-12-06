# Library Management System
[![CI](https://github.com/KV-unit/library-capstone/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/KV-unit/library-capstone/actions/workflows/ci.yml)

A full-stack **Library Management System** built with **NestJS, React, Prisma, and PostgreSQL**. The application provides a centralized digital platform for managing library resources, user accounts, book borrowing, returns, overdue fines, and study-space reservations.

## Live Deployment

- **Client:** https://library-client-sigma.vercel.app
- **API:** https://library-api-bey4.onrender.com
- **API health check:** https://library-api-bey4.onrender.com/health
- **API documentation:** https://library-api-bey4.onrender.com/docs

**Note: the first visit can be slow.** The API runs on the free Render plan, which puts it to sleep after about 15 minutes without visitors. The first request after a break can take up to a minute, so the catalog may look empty or show an error at first. Wait a minute and refresh, or open the API health check above and wait until it says `ok`.

## Screenshots

<p>
  <img src="docs/screenshots/librarian%20dashboard.png" alt="Librarian dashboard" width="48%">
  <img src="docs/screenshots/reading%20list.png" alt="Reading list" width="48%">
</p>
<p>
  <img src="docs/screenshots/space%20booking.png" alt="Space booking" width="48%">
  <img src="docs/screenshots/Admin%20approval%20dashboard.png" alt="Admin approval dashboard" width="48%">
</p>


## User Roles

- **Patron:** Browse the book catalogue, submit borrowing requests, track borrowing activity, review books, and reserve library spaces.
- **Librarian:** Manage books and genres, process borrowing requests and returns, monitor reservations, and oversee library operations.

## Key Features

### 1. Book Catalogue Management
- Browse the library's book collection and view detailed book information.
- Search for books by title or author.
- Filter books by genre.
- View book availability and copy information.
- Create, update, and manage book records through librarian access.

### 2. Authentication and Authorization
- User registration and login.
- JWT-based authentication.
- Role-based access control (RBAC) for patrons and librarians.
- Secure password hashing.
- Protected API endpoints and restricted administrative operations.

### 3. Borrowing and Returns
- Patrons can submit book borrowing requests.
- Librarians can approve or reject borrowing requests.
- Approved requests receive a 14-day borrowing period.
- Book availability is automatically updated during borrowing and returns.
- Overdue fines are calculated at **KSh 0.50 per day**.
- Borrowing history is maintained for accountability and tracking.

### 4. Library Space Reservations
- View available library spaces and their capacities.
- Reserve spaces for selected dates and times.
- Prevent overlapping reservations.
- Allow patrons to view and cancel their bookings.
- Provide librarians with access to all reservations.

### 5. Additional Functionality
- Genre management.
- Book ratings and reviews.
- API request validation and centralized error handling.
- Interactive Swagger API documentation.
- Database migrations and seeding.
- Automated backend testing.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React |
| Frontend tooling | Vite |
| Backend | NestJS |
| Programming languages | TypeScript, JavaScript |
| Database | PostgreSQL |
| Database ORM | Prisma |
| Authentication | JSON Web Tokens (JWT) |
| Authorization | Role-Based Access Control |
| API documentation | Swagger |
| Testing | Jest |
| Version control | Git and GitHub |

## System Architecture

The application follows a **client-server architecture**, separating the frontend, backend business logic, and database operations.

1. **Frontend – React:** Provides the user interface and handles user interactions.
2. **Backend – NestJS:** Processes API requests, manages business logic, authentication, and authorization.
3. **ORM – Prisma:** Handles database queries and communication between the backend and PostgreSQL.
4. **Database – PostgreSQL:** Stores and manages application data, including users, books, genres, borrowing requests, reviews, and reservations.

The frontend communicates with the backend through HTTP requests. Restricted operations require a valid JWT access token and the appropriate user permissions.

### System Architecture Diagram

```mermaid
flowchart TD
    A[Patron] --> C[React Frontend]
    B[Librarian] --> C
    C -->|HTTP requests and JWT| D[NestJS REST API]
    D --> E[Authentication and Authorization]
    D --> F[Application Services]
    E --> F
    F --> G[Prisma ORM]
    G --> H[(PostgreSQL Database)]
```


## Database Design

The system uses a relational database structure to maintain data consistency and enforce relationships between library resources.

The main database models include:

| Model | Responsibility |
|---|---|
| User | Stores account information and user roles. |
| Book | Stores book details, ISBN information, genre, and copy availability. |
| Genre | Organizes books into categories. |
| Review | Stores patron ratings and comments on books. |
| BorrowRequest | Tracks borrowing requests, approvals, returns, and fines. |
| Space | Stores library spaces and their capacities. |
| Booking | Manages reservations for library spaces. |

Database relationships, constraints, and data integrity rules are defined using Prisma.

For the complete database definition, see `api/prisma/schema.prisma`.

### Entity-Relationship Diagram

The diagram represents the seven database models and their relationships.

```mermaid
erDiagram
    User ||--o{ Review : writes
    Book ||--o{ Review : receives
    Genre ||--o{ Book : categorises
    User ||--o{ Booking : makes
    Space ||--o{ Booking : has
    User ||--o{ BorrowRequest : submits
    Book ||--o{ BorrowRequest : requested_in
```



## Project Structure

```text
library-capstone/
│
├── api/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   │
│   ├── src/
│   │   ├── auth/
│   │   ├── books/
│   │   ├── bookings/
│   │   ├── borrow-requests/
│   │   ├── genres/
│   │   ├── reviews/
│   │   ├── spaces/
│   │   ├── users/
│   │   └── prisma/
│   │
│   ├── .env.example
│   └── package.json
│
├── client/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── docs/
│   ├── screenshots/
│   ├── USER-GUIDE.md
│   ├── DEMO-SCRIPT.md
│   └── DEMO-SLIDES.md
│
└── README.md
```

## Getting Started

Follow the instructions below to run the application locally.

### Prerequisites

Ensure you have the following installed:

- [Node.js 24](https://nodejs.org/) (the version CI and Render use; 22 also works locally)
- npm
- [PostgreSQL](https://www.postgresql.org/)
- [Git](https://git-scm.com/)

### 1. Clone the Repository

```bash
git clone https://github.com/KV-unit/library-capstone.git
cd library-capstone
```

If you already have the project locally, you can skip this step.

### 2. Configure the Backend

Navigate to the API directory and install dependencies:

```bash
cd api
npm install
```

Create your environment configuration file:

**Windows PowerShell:**
```powershell
Copy-Item .env.example .env
```

**Linux/macOS:**
```bash
cp .env.example .env
```

Configure the required variables in `api/.env`, including your PostgreSQL connection string and JWT secret.

#### Environment Variables

| Variable | Location | Required | Description |
|---|---|---|---|
| `DATABASE_URL` | `api/.env` | Yes | PostgreSQL connection string. Include `?schema=library`. |
| `JWT_SECRET` | `api/.env` | Yes | Secret used to sign and verify JWT authentication tokens. |
| `PORT` | `api/.env` | No | API listening port. Defaults to `3000`. |
| `CORS_ORIGINS` | `api/.env` | No | Comma-separated list of permitted frontend origins. |
| `VITE_API_URL` | `client/.env` | Yes | Base URL of the NestJS API. |

Example local configuration:

- API: `http://localhost:3000`
- Client: `http://localhost:5173`
- Client API variable: `VITE_API_URL=http://localhost:3000`

For production, configure the API variables in Render and the client
variable in Vercel. Never commit actual credentials or secrets.


Never commit your actual `.env` file or expose database credentials and authentication secrets.

### 3. Set Up the Database

Ensure PostgreSQL is running and your database is created.

Run the database migrations:

```bash
npm run db:migrate
```

Generate the Prisma client:

```bash
npx prisma generate
```

Seed the database with initial demonstration data:

```bash
npm run db:seed
```
**Important:** Database seeding is for local development or a disposable
test database only. Do not run the seed against production. It creates
demonstration accounts, including a librarian account with a publicly
documented password.


### 4. Start the Backend

From the `api` directory, run:

```bash
npm run start:dev
```

The backend API will be available at:

- **API Base URL:** http://localhost:3000
- **Swagger Documentation:** http://localhost:3000/docs

### 5. Configure and Start the Frontend

Open a separate terminal and navigate to the client directory:

```bash
cd client
npm install
```

Create or configure `client/.env`:

```env
VITE_API_URL=http://localhost:3000
```

Start the frontend development server:

```bash
npm run dev
```

The frontend will be available at:

http://localhost:5173

## Demo Accounts

The database seed script creates six demonstration accounts. All accounts use the same default password:

`Password123!`

| Email | Role |
|---|---|
| `librarian@example.com` | LIBRARIAN |
| `amani@example.com` | PATRON |
| `baraka@example.com` | PATRON |
| `chebet@example.com` | PATRON |
| `david@example.com` | PATRON |
| `wambui@example.com` | PATRON |

These accounts allow users to explore the different permissions and functionality available to librarians and patrons.

**Security note:** These are demonstration credentials intended for local development and testing only. Do not use them in production.

## API Documentation

The backend exposes RESTful API endpoints covering:

- Authentication and user management.
- Book catalogue management.
- Genre management.
- Borrowing requests and returns.
- Book reviews.
- Library spaces and reservations.

Swagger provides interactive API documentation, including available endpoints, request parameters, request bodies, and response formats.

Access the documentation at:

http://localhost:3000/docs

Protected endpoints require a JWT access token in the authorization header:

```http
Authorization: Bearer <access_token>
```

Administrative operations are restricted to authenticated users with the `LIBRARIAN` role.

## Testing

Automated backend tests are implemented using Jest.

Run the test suite from the `api` directory:

**Run tests:**
```bash
npm test
```

**Run tests with coverage:**
```bash
npm run test:cov
```

The tests cover selected application services, business logic, and authorization behaviour.

## Project Documentation

Additional project documentation is available in the `docs/` directory.

| Document | Description |
|---|---|
| `USER-GUIDE.md` | Explains how patrons and librarians interact with the application. |
| `DEMO-SCRIPT.md` | Provides a structured walkthrough for demonstrating the system. |
| `DEMO-SLIDES.md` | Contains presentation material for the project demonstration. |
| `DEMO-SLIDES.pptx` | Actual PowerPoint presentation for the project demonstration. |
| `DEPLOYMENT.md` | Explains production deployment and environment configuration. |
| `CONTRIBUTIONS.md` | Records team responsibilities and project contributions. |
| `screenshots/` | Contains application screenshots supporting the project documentation. |

## Security and Data Integrity

The application incorporates several security and data-integrity measures:

- **Password Security:** Passwords are hashed instead of being stored as plain text.
- **JWT Authentication:** Protects restricted API operations.
- **Role-Based Authorization:** Separates patron and librarian permissions.
- **Input Validation:** DTO validation helps ensure incoming data meets expected requirements.
- **Database Constraints:** Maintain relationships and prevent invalid references.
- **Transaction Management:** Protects critical operations such as borrowing and returning books.
- **Booking Conflict Prevention:** Prevents overlapping library-space reservations.
- **Environment Configuration:** Keeps sensitive credentials outside version control.

## Future Enhancements

Potential areas for future development include:

- Automated notifications for borrowing deadlines and booking updates.
- Advanced reporting and library analytics.
- Improved book discovery and personalized recommendations.
- Additional accessibility and usability improvements.

## Repository

**GitHub:** [Library Management System](https://github.com/KV-unit/library-capstone)

---

*Developed as a full-stack software engineering project demonstrating frontend development, backend API design, database management, authentication, authorization, and software testing.*
