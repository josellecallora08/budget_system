# Quick Setup Guide

## Python on Windows

On Windows, use `py` instead of `python`:
- ✅ `py --version` (works)
- ❌ `python --version` (may not work)

## Installation Steps

1. **Install dependencies** (already done):
   ```powershell
   py -m pip install -r requirements.txt
   ```

2. **Set up PostgreSQL database**:
   - Install PostgreSQL if not already installed
   - Create a database:
     ```sql
     CREATE DATABASE budget_db;
     ```

3. **Create `.env` file** in the project root:
   ```env
   DATABASE_URL=postgresql://username:password@localhost:5432/budget_db
   SECRET_KEY=your-secret-key-here
   ```
   Replace `username` and `password` with your PostgreSQL credentials.

4. **Run the application**:
   ```powershell
   py -m uvicorn main:app --reload
   ```

5. **Access the API**:
   - API: http://localhost:8000
   - Swagger UI: http://localhost:8000/docs
   - ReDoc: http://localhost:8000/redoc

## Running Commands

All commands use `py` instead of `python`:
- `py -m pip install package_name`
- `py -m uvicorn main:app --reload`
- `py main.py` (if you add `if __name__ == "__main__"`)

## Troubleshooting

If you get "Python was not found":
- Use `py` command instead of `python`
- Or add Python to your PATH (Settings > Apps > Advanced app settings > App execution aliases)
