# SecureBank – Smart Banking Application

A secure banking application built using React.js, Spring Boot, and MySQL. SecureBank provides customer banking operations and administrative management through a modern web interface and RESTful APIs.

## 🎥 Project Demo

[▶ Watch SecureBank Project Demo (13 minutes 44 seconds)](https://drive.google.com/file/d/1nSPYhHdOWk7FOCEvlRs9i3-ZLMxK-1r5/view?usp=drive_link)

## ✨ Features

### Customer
- Customer registration and login
- Account management
- Deposit and withdrawal operations
- Fund transfers between accounts
- Transaction history and statements
- Customer profile management
- Password reset functionality

### Admin
- Admin authentication
- Customer and account management
- Transaction monitoring

### Security
- JWT-based authentication
- Role-based access control
- Customer data isolation
- Password hashing
- Transaction validation
- Idempotency protection against duplicate transaction requests

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, HTML5, CSS3, JavaScript |
| Backend | Java, Spring Boot |
| Database | MySQL 8 |
| API | RESTful APIs |
| Testing | JUnit 5, Mockito |
| Build Tool | Maven |
| Development Tools | VS Code, MySQL Workbench, Postman |

## 📁 Project Structure

```text
SecureBank/
├── backend/
│   ├── src/
│   ├── pom.xml
│   └── mvnw
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
├── securebank-api.http
├── .gitignore
└── README.md
```

## ⚙️ Local Setup

### Prerequisites
- Java JDK
- Node.js and npm
- MySQL Server 8
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Vaishnavi4007/SecureBank.git
cd SecureBank
```

### 2. Configure the database

Create a MySQL database named `securebank`.

Configure these environment variables before starting the backend:

```text
DB_USERNAME=your_mysql_username
DB_PASSWORD=your_mysql_password
JWT_SECRET=your_secure_jwt_secret
```

Never commit actual credentials or secrets to GitHub.

### 3. Start the backend

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Backend URL: `http://localhost:8080`

### 4. Start the frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

## 🧪 API Testing

The repository includes `securebank-api.http`, which contains API requests for testing backend endpoints.

## 👩‍💻 Developer

**Vaishnavi Yenduri**

GitHub: [Vaishnavi4007](https://github.com/Vaishnavi4007)

## ⚠️ Disclaimer

SecureBank is an educational and portfolio project. It is not a production banking system and should not be used to handle real financial transactions.
