# FinTrack Python Backend (FastAPI + SQLAlchemy)

This is a clean, production-ready backend for your project, with a proper database and a fully wired API.

## Tech
- FastAPI (Python) for the API
- SQLAlchemy ORM
- SQLite by default (swap to MySQL/Postgres by changing `DATABASE_URL` in `.env`)
- CORS enabled for your frontend
- File uploads for invoices

## Endpoints (base URL: http://localhost:8000)
- `GET /health`
- `POST /signup` { name, email, password } -> User
- `POST /login` { email, password } -> User
- `GET /users/{user_id}/expenses` -> [Expense]
- `POST /users/{user_id}/expenses` { name, category, amount, date } -> Expense
- `DELETE /expenses/{expense_id}`
- `GET /users/{user_id}/budgets`
- `POST /users/{user_id}/budgets` { category, monthly_limit }
- `GET /users/{user_id}/goals`
- `POST /users/{user_id}/goals` { goal_name, target_amount, deadline }
- `GET /users/{user_id}/invoices`
- `POST /users/{user_id}/invoices` (multipart/form-data, field `file`)

## Quickstart
1. Create a virtual environment and install deps:
   ```bash
   pip install -r requirements.txt
   ```
2. Run the API:
   ```bash
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```
3. Open Swagger docs: `http://localhost:8000/docs`

## Configure DB
- SQLite (default): `DATABASE_URL=sqlite:///./fintrack.db`
- MySQL: `DATABASE_URL=mysql+pymysql://user:pass@host:3306/fintrack`
- Postgres: `DATABASE_URL=postgresql+psycopg://user:pass@host:5432/fintrack`

## Frontend integration (fetch examples)
```js
const API = "http://localhost:8000";

// signup
await fetch(API + "/signup", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name, email, password }),
}).then(r => r.json());

// list expenses
await fetch(API + `/users/${userId}/expenses`).then(r => r.json());

// add expense
await fetch(API + `/users/${userId}/expenses`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name, category, amount, date }),
}).then(r => r.json());
```
