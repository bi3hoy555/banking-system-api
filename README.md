# 🏦 Banking System API

A secure banking system backend built with **Node.js**, **Express**, and **MongoDB**.

## ✨ Features

- 🔐 JWT Authentication with 4 roles (Customer, Teller, Manager, Admin)
- 🏦 Multi-account support (Savings, Checking, Fixed Deposit, Loan)
- 💸 Deposit, Withdrawal & Transfer with transaction fees
- 📊 Complete transaction history with reference numbers
- 💳 Loan system with auto interest calculation & monthly payments
- 🔢 Auto-generated account numbers & transaction references
- 💰 Daily/Monthly transaction limits
- 📈 Loan repayment tracking

## 🛠 Tech Stack
Node.js • Express.js • MongoDB • Mongoose • JWT • bcryptjs

## 🚀 Getting Started

```bash
git clone https://github.com/bi3hoy555/banking-system-api
cd banking-system-api
npm install
cp .env.example .env
npm run dev
```

## 📡 API Endpoints

### Auth
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/auth/me | Private |

### Accounts
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | /api/accounts | Private |
| POST | /api/accounts/open | Private |
| GET | /api/accounts/:id | Private |
| GET | /api/accounts/:id/transactions | Private |
| POST | /api/accounts/deposit | Teller/Admin |
| POST | /api/accounts/withdraw | Private |
| POST | /api/accounts/transfer | Private |

### Loans
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /api/loans/apply | Private |
| GET | /api/loans/my | Private |
| GET | /api/loans | Admin/Manager |
| PUT | /api/loans/:id/approve | Admin/Manager |
| PUT | /api/loans/:id/reject | Admin/Manager |
| POST | /api/loans/:id/repay | Private |

## 💡 Loan Interest Rates
| Type | Rate |
|------|------|
| Personal | 15% |
| Home | 10% |
| Car | 12% |
| Education | 8% |
| Business | 14% |

## 👤 Author
**Bishoy Ibrahim** — [github.com/bi3hoy555](https://github.com/bi3hoy555)
