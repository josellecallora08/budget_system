from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from database import get_db
from schemas import ExpenseByCategoryChart, MonthlyTrendChart, ChartDataPoint
from models import Expense, Salary, MonthlySummary, Category

router = APIRouter(prefix="/charts", tags=["charts"])

@router.get("/expenses-by-category", response_model=List[ExpenseByCategoryChart])
def get_expenses_by_category(
    month: Optional[int] = Query(None, ge=1, le=12),
    year: Optional[int] = Query(None, ge=2000, le=2100),
    db: Session = Depends(get_db)
):
    """Get total expenses grouped by category for chart visualization"""
    query = db.query(
        Category.name.label('category'),
        func.sum(Expense.amount).label('total')
    ).join(
        Expense, Category.id == Expense.category_id
    ).filter(Category.type == 'expense')
    
    if month:
        query = query.filter(Expense.month == month)
    if year:
        query = query.filter(Expense.year == year)
    
    results = query.group_by(Category.name).all()
    return [ExpenseByCategoryChart(category=r.category, total=float(r.total or 0)) for r in results]

@router.get("/monthly-trend", response_model=List[MonthlyTrendChart])
def get_monthly_trend(
    year: int = Query(..., ge=2000, le=2100),
    db: Session = Depends(get_db)
):
    """Get monthly income, expenses, and savings trend for a year"""
    summaries = db.query(MonthlySummary).filter(
        MonthlySummary.year == year
    ).order_by(MonthlySummary.month).all()
    
    # If no summaries exist, calculate them
    if not summaries:
        for month in range(1, 13):
            from crud import calculate_monthly_summary
            calculate_monthly_summary(db, month, year)
        summaries = db.query(MonthlySummary).filter(
            MonthlySummary.year == year
        ).order_by(MonthlySummary.month).all()
    
    return [
        MonthlyTrendChart(
            month=s.month,
            year=s.year,
            income=s.total_income,
            expenses=s.total_expenses,
            savings=s.savings
        )
        for s in summaries
    ]

@router.get("/deductions-breakdown/{salary_id}", response_model=List[ChartDataPoint])
def get_deductions_breakdown(salary_id: int, db: Session = Depends(get_db)):
    """Get deductions breakdown for a specific salary"""
    from models import SalaryDeduction
    deductions = db.query(
        Category.name.label('label'),
        SalaryDeduction.amount.label('value')
    ).join(
        SalaryDeduction, Category.id == SalaryDeduction.category_id
    ).filter(
        SalaryDeduction.salary_id == salary_id
    ).all()
    
    return [ChartDataPoint(label=d.label, value=float(d.value)) for d in deductions]

@router.get("/yearly-comparison", response_model=List[ChartDataPoint])
def get_yearly_comparison(
    years: List[int] = Query(..., description="List of years to compare"),
    db: Session = Depends(get_db)
):
    """Compare total savings across multiple years"""
    results = []
    for year in years:
        total_savings = db.query(func.sum(MonthlySummary.savings)).filter(
            MonthlySummary.year == year
        ).scalar() or 0.0
        results.append(ChartDataPoint(label=str(year), value=float(total_savings)))
    
    return results

@router.get("/category-expense-trend", response_model=List[ChartDataPoint])
def get_category_expense_trend(
    category_id: int,
    year: int = Query(..., ge=2000, le=2100),
    db: Session = Depends(get_db)
):
    """Get monthly expense trend for a specific category"""
    expenses = db.query(
        Expense.month,
        func.sum(Expense.amount).label('total')
    ).filter(
        Expense.category_id == category_id,
        Expense.year == year
    ).group_by(Expense.month).order_by(Expense.month).all()
    
    month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", 
                   "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    
    return [
        ChartDataPoint(
            label=month_names[e.month - 1],
            value=float(e.total or 0)
        )
        for e in expenses
    ]
