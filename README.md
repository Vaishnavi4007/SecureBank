# 🏦 SecureBank – Smart Banking Application

**SecureBank** is a full-stack banking application developed using Java, Spring Boot, React.js, and MySQL. It provides secure banking operations such as customer registration, authentication, account management, deposits, withdrawals, money transfers, and transaction history.

The application follows a layered architecture with RESTful APIs, JWT-based authentication, and database transaction management to support reliable banking operations.

---

## 🎥 Project Demo Video

Watch the complete demonstration of the SecureBank application:

▶️ **[Watch SecureBank Project Demo](https://drive.google.com/file/d/1nSPYhHdOWk7FOCEvlRs9i3-ZLMxK-1r5/view)**

---

## 🚀 Features

### 👤 Customer Management
- Customer registration and login.
- JWT-based authentication.
- Secure password hashing using BCrypt.
- View and update customer profiles.
- Change password functionality.
- Password recovery using security questions.
- Failed login attempt tracking and temporary account locking.

### 🏦 Account Management
- Create savings and current accounts.
- View customer bank accounts.
- Generate unique account numbers.
- Display account balances and account status.
- Validate account ownership before operations.

### 💰 Banking Transactions
- Deposit money into bank accounts.
- Withdraw money from accounts.
- Transfer money between accounts.
- View transaction history.
- Maintain transaction records.
- Validate sufficient account balance.
- Use idempotency keys to help prevent duplicate transaction processing.
- Maintain consistent balance updates using database transactions.

### 🔐 Security
- Spring Security integration.
- JWT authentication and authorization.
- Role-based access control.
- BCrypt password hashing.
- Input validation.
- Centralized exception handling.
- Protected customer resources.
- Account ownership verification.

### 👨‍💼 Admin Management
- Administrative authentication and authorization.
- Customer management.
- Customer account status management.
- Administrative access to protected operations.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js 19, HTML5, CSS3, JavaScript |
| Backend | Java 27, Spring Boot 4.2 |
| Database | MySQL 8.0 |
| API | RESTful APIs |
| ORM | Spring Data JPA, Hibernate |
| Security | Spring Security, JWT, BCrypt |
| Testing | JUnit 5, Mockito |
| Build Tool | Apache Maven |
| Development Tools | VS Code, MySQL Workbench, VS Code REST Client |

---

## 🏗️ Project Architecture

SecureBank follows a layered architecture:

```text
React.js Frontend
       |
       | HTTP Requests / REST APIs
       |
Spring Boot Backend
       |
       |-- Controller Layer
       |
       |-- Service Layer
       |
       |-- Repository Layer
       |
       |-- Security Layer
       |
       |-- DTO Layer
       |
       |
MySQL Database
```

### Project Folder Structure

```text
SecureBank/
│
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/securebank/backend/
│   │   │   │   ├── controller/
│   │   │   │   ├── service/
│   │   │   │   ├── repository/
│   │   │   │   ├── entity/
│   │   │   │   ├── dto/
│   │   │   │   └── security/
│   │   │   │
│   │   │   └── resources/
│   │   │       └── application.properties
│   │   │
│   │   └── test/
│   │
│   └── pom.xml
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   │
│   └── package.json
│
└── README.md
```

---

## ⚙️ Installation and Setup

### Prerequisites

Make sure the following software is installed:

- Java JDK 27
- Apache Maven
- Node.js and npm
- MySQL Server 8.0
- Git
- Visual Studio Code

### 1. Clone the Repository

```bash
git clone https://github.com/Vaishnavi4007/SecureBank.git
```

Navigate to the project directory:

```bash
cd SecureBank
```

### 2. Database Configuration

Open MySQL Workbench and execute:

```sql
CREATE DATABASE securebank;
```

Configure the database credentials using environment variables.

### 3. Backend Configuration

Navigate to the backend directory:

```bash
cd backend
```

Configure the following environment variables in your operating system:

```text
DB_USERNAME=your_mysql_username
DB_PASSWORD=your_mysql_password
JWT_SECRET=your_long_random_secret
```

Do not commit actual database credentials or JWT secrets to GitHub.

Start the Spring Boot application:

```bash
mvn spring-boot:run
```

Backend server:

```text
http://localhost:8080
```

### 4. Frontend Configuration

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install the required dependencies:

```bash
npm install
```

Start the React development server:

```bash
npm run dev
```

Frontend application:

```text
http://localhost:5173
```

---

## 🔗 Main REST API Endpoints

| HTTP Method | Endpoint | Description |
|---|---|---|
| POST | `/api/customers/register` | Register a new customer |
| POST | `/api/customers/login` | Customer login |
| GET | `/api/customers/profile` | Get customer profile |
| PUT | `/api/customers/profile` | Update customer profile |
| POST | `/api/accounts/create/{customerId}` | Create a bank account |
| GET | `/api/accounts/customer/{customerId}` | Get customer accounts |
| POST | `/api/transactions/deposit/{accountId}` | Deposit money |
| POST | `/api/transactions/withdraw/{accountId}` | Withdraw money |
| POST | `/api/transactions/transfer` | Transfer money |
| GET | `/api/transactions/customer/{customerId}` | Get transaction history |

**Note:** Protected endpoints require a valid JWT Bearer token. Deposit, withdrawal, and transfer operations require an `Idempotency-Key` header.

---

## 🗄️ Database Design

The application uses MySQL with the following main tables:

| Table | Description |
|---|---|
| `customer` | Stores customer details and authentication information |
| `accounts` | Stores bank account details and balances |
| `transactions` | Stores deposit, withdrawal, and transfer records |
| `idempotency_requests` | Stores transaction idempotency request details |
| `password_reset_tokens` | Stores hashed password reset tokens |

---

## 🧪 Testing

The project uses the following testing tools:

- **JUnit 5:** Unit testing.
- **Mockito:** Mocking dependencies and testing service logic.
- **VS Code REST Client:** Testing REST API endpoints.

Run backend tests using:

```bash
mvn test
```

---

## 🔒 Security Considerations

- Passwords are stored using BCrypt hashing.
- JWT is used for stateless authentication.
- Role-based authorization protects restricted endpoints.
- Account ownership is verified before customer operations.
- Financial transactions use database transaction management.
- Idempotency keys help protect against duplicate transaction requests.
- Sensitive credentials are configured through environment variables.

**Disclaimer:** SecureBank is an educational and demonstration project. It is not intended for handling real financial transactions without further security audits, regulatory compliance, and production deployment hardening.

---

## 👩‍💻 Author

**Vaishnavi Yenduri**

- GitHub: [Vaishnavi4007](https://github.com/Vaishnavi4007)
- Project Repository: [SecureBank – Smart Banking Application](https://github.com/Vaishnavi4007/SecureBank)

---

## ⭐ Support

If you find this project interesting, please consider giving the repository a ⭐ on GitHub!

**Thank you for visiting SecureBank!**