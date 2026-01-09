from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from typing import List, Optional, Tuple
from datetime import date
from models import Category, Salary, SalaryDeduction, Expense, MonthlySummary
from schemas import (
    CategoryCreate, CategoryUpdate,
    SalaryCreate, SalaryUpdate,
    ExpenseCreate, ExpenseUpdate
)

# Category CRUD
def get_category(db: Session, category_id: int):
    return db.query(Category).filter(Category.id == category_id).first()

def get_categories(db: Session, skip: int = 0, limit: int = 100, category_type: Optional[str] = None):
    query = db.query(Category)
    if category_type:
        query = query.filter(Category.type == category_type)
    return query.offset(skip).limit(limit).all()

def create_category(db: Session, category: CategoryCreate):
    db_category = Category(**category.model_dump())
    db.add(db_category)
    db.commit()
    db.refresh(db_category)
    return db_category

def update_category(db: Session, category_id: int, category_update: CategoryUpdate):
    db_category = get_category(db, category_id)
    if not db_category:
        return None
    
    update_data = category_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_category, field, value)
    
    db.commit()
    db.refresh(db_category)
    return db_category

def delete_category(db: Session, category_id: int):
    db_category = get_category(db, category_id)
    if not db_category:
        return None
    db.delete(db_category)
    db.commit()
    return db_category

# Salary CRUD
def calculate_net_pay(gross_salary: float, deductions: List[SalaryDeduction]) -> Tuple[float, float]:
    total_deductions = sum(d.amount for d in deductions)
    net_pay = gross_salary - total_deductions
    return net_pay, total_deductions

def get_salary(db: Session, salary_id: int):
    return db.query(Salary).filter(Salary.id == salary_id).first()

def get_salaries(db: Session, skip: int = 0, limit: int = 100, month: Optional[int] = None, year: Optional[int] = None):
    query = db.query(Salary)
    if month:
        query = query.filter(Salary.month == month)
    if year:
        query = query.filter(Salary.year == year)
    return query.order_by(Salary.year.desc(), Salary.month.desc()).offset(skip).limit(limit).all()

def create_salary(db: Session, salary: SalaryCreate):
    # Calculate total deductions first
    total_deductions = sum(d.amount for d in salary.deductions)
    net_pay = salary.gross_salary - total_deductions
    
    # Create salary record with calculated values
    salary_data = salary.model_dump(exclude={'deductions'})
    salary_data['net_pay'] = net_pay
    salary_data['total_deductions'] = total_deductions
    db_salary = Salary(**salary_data)
    db.add(db_salary)
    db.flush()  # Flush to get the ID
    
    # Create deductions
    for deduction_data in salary.deductions:
        db_deduction = SalaryDeduction(
            salary_id=db_salary.id,
            **deduction_data.model_dump()
        )
        db.add(db_deduction)
    
    db.commit()
    db.refresh(db_salary)
    return db_salary

def update_salary(db: Session, salary_id: int, salary_update: SalaryUpdate):
    db_salary = get_salary(db, salary_id)
    if not db_salary:
        return None
    
    # Update basic fields
    update_data = salary_update.model_dump(exclude_unset=True, exclude={'deductions'})
    for field, value in update_data.items():
        setattr(db_salary, field, value)
    
    # Update deductions if provided
    if salary_update.deductions is not None:
        # Delete existing deductions
        db.query(SalaryDeduction).filter(SalaryDeduction.salary_id == salary_id).delete()
        
        # Add new deductions
        for deduction_data in salary_update.deductions:
            db_deduction = SalaryDeduction(
                salary_id=db_salary.id,
                **deduction_data.model_dump()
            )
            db.add(db_deduction)
    
    # Always recalculate net pay and total deductions from current state
    db_deductions = db.query(SalaryDeduction).filter(SalaryDeduction.salary_id == salary_id).all()
    db_salary.net_pay, db_salary.total_deductions = calculate_net_pay(db_salary.gross_salary, db_deductions)
    
    db.commit()
    db.refresh(db_salary)
    return db_salary

def delete_salary(db: Session, salary_id: int):
    db_salary = get_salary(db, salary_id)
    if not db_salary:
        return None
    db.delete(db_salary)
    db.commit()
    return db_salary

# Expense CRUD
def get_expense(db: Session, expense_id: int):
    return db.query(Expense).filter(Expense.id == expense_id).first()

def get_expenses(db: Session, skip: int = 0, limit: int = 100, month: Optional[int] = None, year: Optional[int] = None, category_id: Optional[int] = None):
    query = db.query(Expense)
    if month:
        query = query.filter(Expense.month == month)
    if year:
        query = query.filter(Expense.year == year)
    if category_id:
        query = query.filter(Expense.category_id == category_id)
    return query.order_by(Expense.date.desc()).offset(skip).limit(limit).all()

def create_expense(db: Session, expense: ExpenseCreate):
    expense_data = expense.model_dump()
    expense_data['month'] = expense.date.month
    expense_data['year'] = expense.date.year
    db_expense = Expense(**expense_data)
    db.add(db_expense)
    db.commit()
    db.refresh(db_expense)
    return db_expense

def update_expense(db: Session, expense_id: int, expense_update: ExpenseUpdate):
    db_expense = get_expense(db, expense_id)
    if not db_expense:
        return None
    
    update_data = expense_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_expense, field, value)
        if field == 'date':
            db_expense.month = value.month
            db_expense.year = value.year
    
    db.commit()
    db.refresh(db_expense)
    return db_expense

def delete_expense(db: Session, expense_id: int):
    db_expense = get_expense(db, expense_id)
    if not db_expense:
        return None
    db.delete(db_expense)
    db.commit()
    return db_expense

# Monthly Summary
def calculate_monthly_summary(db: Session, month: int, year: int):
    # Get total income (from salaries)
    total_income = db.query(func.sum(Salary.net_pay)).filter(
        Salary.month == month,
        Salary.year == year
    ).scalar() or 0.0
    
    # Get total expenses
    total_expenses = db.query(func.sum(Expense.amount)).filter(
        Expense.month == month,
        Expense.year == year
    ).scalar() or 0.0
    
    net_income = total_income - total_expenses
    savings = net_income  # Savings is what's left after expenses
    
    # Update or create monthly summary
    db_summary = db.query(MonthlySummary).filter(
        MonthlySummary.month == month,
        MonthlySummary.year == year
    ).first()
    
    if db_summary:
        db_summary.total_income = total_income
        db_summary.total_expenses = total_expenses
        db_summary.net_income = net_income
        db_summary.savings = savings
    else:
        db_summary = MonthlySummary(
            month=month,
            year=year,
            total_income=total_income,
            total_expenses=total_expenses,
            net_income=net_income,
            savings=savings
        )
        db.add(db_summary)
    
    db.commit()
    db.refresh(db_summary)
    return db_summary

def get_monthly_summary(db: Session, month: int, year: int):
    return db.query(MonthlySummary).filter(
        MonthlySummary.month == month,
        MonthlySummary.year == year
    ).first()

def get_monthly_summaries(db: Session, skip: int = 0, limit: int = 100, year: Optional[int] = None):
    query = db.query(MonthlySummary)
    if year:
        query = query.filter(MonthlySummary.year == year)
    return query.order_by(MonthlySummary.year.desc(), MonthlySummary.month.desc()).offset(skip).limit(limit).all()
