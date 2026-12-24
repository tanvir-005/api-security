# AuthLab

A small authentication practice project built with Express, TypeScript, and SQLite.

The purpose of this project is to understand common web authentication and security mechanisms through practical implementation.

## Tech Stack

- Node.js
- Express.js
- TypeScript
- SQLite
- better-sqlite3
- bcrypt
- JWT


## Features

### Authentication
- [x] User registration
- [x] Password hashing with bcrypt
- [x] User login
- [x] Password verification with bcrypt
- [x] Session-based authentication
- [x] Session creation after login
- [x] Protected routes using session middleware
- [x] Session destruction on logout
- [x] JWT authentication
- [x] Access and refresh tokens
- [ ] Token expiration, rotation, and revocation

### Authorization
- [ ] Role-Based Access Control (RBAC)

### API Security
- [ ] Rate limiting and throttling
- [ ] HTTP security headers
- [ ] CORS configuration

### Browser Security
- [ ] HttpOnly cookies
- [ ] localStorage
- [ ] sessionStorage
- [ ] Comparison of browser storage mechanisms

### Third-Party Authentication
- [ ] OAuth 2.0
- [ ] OpenID Connect (OIDC)
- [ ] Google authentication

## Project Structure

```text
backend/
├── database/
│   └── db.ts
├── src/
│   ├── controllers/
│   │   └── auth.controller.ts
│   ├── routes/
│   │   └── auth.routes.ts
│   ├── database/
│   │   └── db.ts
│   └── server.ts
├── .gitignore
├── package.json
├── package-lock.json
└── tsconfig.json
```

*Note: Keep the database connection file in `src/database/`.*

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Start the development server

```bash
npm run dev
```

The server runs at:

```text
http://localhost:3000
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Check API status |
| GET | `/db-test` | Test database connection |
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Login a user |

## Learnings

### 1. Password Hashing with bcrypt

- Passwords should never be stored as plain text.
- `bcrypt.hash()` generates a password hash.
- Salt rounds determine the computational cost of hashing.
- `bcrypt.compare()` verifies a password against its stored hash.
- Password hashing is one-way; passwords are not decrypted during login.

### 2. User Registration

- Accepting user credentials through HTTP request bodies.
- Validating required fields.
- Checking whether an email is already registered.
- Storing user information in SQLite.
- Using parameterized SQL queries to prevent SQL injection.

### 3. User Login

- Retrieving users using their email address.
- Comparing submitted passwords with stored hashes.
- Returning appropriate HTTP status codes.
- Avoiding unnecessary exposure of sensitive user information.

## Learning Objectives

By completing this project, I aim to understand:

- How session-based authentication works.
- How JWT authentication differs from session authentication.
- How access and refresh tokens work.
- How token expiration, revocation, and rotation are implemented.
- How authorization and RBAC protect resources.
- How cookies and browser storage differ.
- How CORS and HTTP security headers affect API security.
- How OAuth 2.0 and OpenID Connect enable third-party authentication.

---

**AuthLab is a learning project, not a production-ready authentication system.**