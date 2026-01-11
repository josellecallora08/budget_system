# Budget System API

A comprehensive FastAPI application for managing personal budgets with salary tracking, expense management, and financial analytics.

## Features

- **Salary Management**: Track gross salary, deductions, and automatically calculate net pay
- **Editable Categories**: Create and manage categories for deductions and expenses
- **Expense Tracking**: Record expenses with categories and dates
- **Monthly Summaries**: Automatic calculation of monthly income, expenses, and savings
- **Charts & Analytics**: Multiple chart endpoints for data visualization
  - Expenses by category
  - Monthly trends
  - Deductions breakdown
  - Yearly comparisons
  - Category expense trends
- **AI Budget Analysis**: Get personalized budget feedback and expense suggestions using Groq AI
  - Budget assessment and recommendations
  - Suggestions for expenses you might have forgotten

## Tech Stack

- **FastAPI**: Modern, fast web framework for building APIs
- **PostgreSQL**: Relational database
- **SQLAlchemy**: ORM for database operations
- **Pydantic**: Data validation using Python type annotations

## Setup Instructions

### 1. Prerequisites

- Python 3.8+
- PostgreSQL 12+
- pip (Python package manager)

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Database Setup

**Option 1: Automatic Setup (Recommended)**

Run the database initialization script:
```bash
py init_db.py
```

This will:
- Create the `budget_system` database if it doesn't exist
- Create all necessary tables
- Use default credentials: `postgres` user with password `1234` on `localhost`

**Option 2: Manual Setup**

1. Create a PostgreSQL database:
```sql
CREATE DATABASE budget_system;
```

2. Create a `.env` file in the project root:
```env
DATABASE_URL=postgresql://postgres:1234@localhost:5432/budget_system
SECRET_KEY=your-secret-key-here
GROQ_API_KEY=your-groq-api-key-here
```

**Note:** The `GROQ_API_KEY` is optional but required for the AI Budget Analysis feature. Get your API key from [Groq Console](https://console.groq.com/).

**Default Database Configuration:**
- Database: `budget_system`
- Host: `localhost`
- Port: `5432`
- User: `postgres`
- Password: `1234`

To use different credentials, modify `init_db.py` or set the `DATABASE_URL` environment variable.

### 4. Run the Application

```bash
uvicorn main:app --reload
```

The API will be available at `http://localhost:8000`

### 5. Access API Documentation

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## API Endpoints

### Categories
- `POST /categories/` - Create a new category
- `GET /categories/` - Get all categories (with optional type filter)
- `GET /categories/{category_id}` - Get a specific category
- `PUT /categories/{category_id}` - Update a category
- `DELETE /categories/{category_id}` - Delete a category

### Salary
- `POST /salary/` - Create a new salary record with deductions
- `GET /salary/` - Get all salary records (with optional month/year filter)
- `GET /salary/{salary_id}` - Get a specific salary record
- `PUT /salary/{salary_id}` - Update a salary record
- `DELETE /salary/{salary_id}` - Delete a salary record

### Expenses
- `POST /expenses/` - Create a new expense
- `GET /expenses/` - Get all expenses (with optional filters)
- `GET /expenses/{expense_id}` - Get a specific expense
- `PUT /expenses/{expense_id}` - Update an expense
- `DELETE /expenses/{expense_id}` - Delete an expense

### Monthly Summaries
- `GET /summaries/monthly/{month}/{year}` - Get or calculate monthly summary
- `GET /summaries/monthly` - Get all monthly summaries
- `POST /summaries/recalculate/{month}/{year}` - Manually recalculate summary

### Charts
- `GET /charts/expenses-by-category` - Expenses grouped by category
- `GET /charts/monthly-trend?year={year}` - Monthly income/expenses trend
- `GET /charts/deductions-breakdown/{salary_id}` - Deductions breakdown for a salary
- `GET /charts/yearly-comparison?years={year1}&years={year2}` - Compare savings across years
- `GET /charts/category-expense-trend?category_id={id}&year={year}` - Monthly trend for a category

### Salary Computation (TRAIN Law)
- `POST /compute/salary` - Compute salary breakdown with TRAIN Law tax and mandatory benefits
- `GET /compute/tax-brackets` - Get TRAIN Law tax brackets information
- `POST /compute/budget-analysis` - Get AI-powered budget analysis and expense suggestions (requires GROQ_API_KEY)

## Example Usage

### Create a Category
```bash
curl -X POST "http://localhost:8000/categories/" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Tax",
    "description": "Income tax deduction",
    "type": "deduction"
  }'
```

### Create a Salary Record
```bash
curl -X POST "http://localhost:8000/salary/" \
  -H "Content-Type: application/json" \
  -d '{
    "gross_salary": 5000.0,
    "month": 12,
    "year": 2024,
    "date": "2024-12-01",
    "deductions": [
      {"category_id": 1, "amount": 500.0},
      {"category_id": 2, "amount": 200.0}
    ]
  }'
```

### Add an Expense
```bash
curl -X POST "http://localhost:8000/expenses/" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 150.0,
    "description": "Grocery shopping",
    "category_id": 3,
    "date": "2024-12-15"
  }'
```

### Get Monthly Summary
```bash
curl "http://localhost:8000/summaries/monthly/12/2024"
```

### Get Chart Data
```bash
curl "http://localhost:8000/charts/expenses-by-category?month=12&year=2024"
```

## Database Schema

- **categories**: Stores category information (name, type, description)
- **salaries**: Stores salary records (gross, net, deductions, date)
- **salary_deductions**: Stores individual deductions for each salary
- **expenses**: Stores expense records (amount, category, date)
- **monthly_summaries**: Stores computed monthly summaries (income, expenses, savings)

## Notes

- Net pay is automatically calculated as: `gross_salary - total_deductions`
- Monthly summaries are automatically recalculated when expenses are added/updated/deleted
- Categories must be created before they can be used in salaries or expenses
- Category types must be: `deduction`, `expense`, or `income`

## License

MIT
