from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from database import get_db
from schemas import ExpenseCreate, ExpenseUpdate, ExpenseResponse
import crud

router = APIRouter(prefix="/expenses", tags=["expenses"])

@router.post("/", response_model=ExpenseResponse, status_code=201)
def create_expense(expense: ExpenseCreate, db: Session = Depends(get_db)):
    """Create a new expense"""
    # Validate category exists and is expense type
    category = crud.get_category(db, expense.category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    if category.type != "expense":
        raise HTTPException(status_code=400, detail=f"Category {category.name} is not an expense category")
    
    db_expense = crud.create_expense(db, expense)
    # Recalculate monthly summary
    crud.calculate_monthly_summary(db, db_expense.month, db_expense.year)
    return db_expense

@router.get("/", response_model=List[ExpenseResponse])
def read_expenses(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    month: Optional[int] = Query(None, ge=1, le=12),
    year: Optional[int] = Query(None, ge=2000, le=2100),
    category_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    """Get all expenses, optionally filtered by month, year, and category"""
    return crud.get_expenses(db, skip=skip, limit=limit, month=month, year=year, category_id=category_id)

@router.get("/{expense_id}", response_model=ExpenseResponse)
def read_expense(expense_id: int, db: Session = Depends(get_db)):
    """Get a specific expense by ID"""
    expense = crud.get_expense(db, expense_id)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense

@router.put("/{expense_id}", response_model=ExpenseResponse)
def update_expense(
    expense_id: int,
    expense_update: ExpenseUpdate,
    db: Session = Depends(get_db)
):
    """Update an expense"""
    if expense_update.category_id is not None:
        category = crud.get_category(db, expense_update.category_id)
        if not category:
            raise HTTPException(status_code=404, detail="Category not found")
        if category.type != "expense":
            raise HTTPException(status_code=400, detail=f"Category {category.name} is not an expense category")
    
    expense = crud.get_expense(db, expense_id)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    
    old_month = expense.month
    old_year = expense.year
    
    db_expense = crud.update_expense(db, expense_id, expense_update)
    
    # Recalculate monthly summaries for both old and new months
    crud.calculate_monthly_summary(db, old_month, old_year)
    if expense_update.date:
        crud.calculate_monthly_summary(db, expense_update.date.month, expense_update.date.year)
    elif db_expense:
        crud.calculate_monthly_summary(db, db_expense.month, db_expense.year)
    
    return db_expense

@router.delete("/{expense_id}", status_code=204)
def delete_expense(expense_id: int, db: Session = Depends(get_db)):
    """Delete an expense"""
    expense = crud.get_expense(db, expense_id)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    
    month = expense.month
    year = expense.year
    
    crud.delete_expense(db, expense_id)
    # Recalculate monthly summary
    crud.calculate_monthly_summary(db, month, year)
    return None
