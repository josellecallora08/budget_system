from fastapi import APIRouter, Depends, HTTPException, Query, Path
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from database import get_db
from schemas import MonthlySummaryResponse
from models import MonthlySummary, Salary, Expense
import crud

router = APIRouter(prefix="/summaries", tags=["summaries"])

@router.get("/monthly/{month}/{year}", response_model=MonthlySummaryResponse)
def get_monthly_summary(
    month: int = Path(..., ge=1, le=12),
    year: int = Path(..., ge=2000, le=2100),
    db: Session = Depends(get_db)
):
    """Get or calculate monthly summary for a specific month and year"""
    summary = crud.calculate_monthly_summary(db, month, year)
    return summary

@router.get("/monthly", response_model=List[MonthlySummaryResponse])
def get_monthly_summaries(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    year: Optional[int] = Query(None, ge=2000, le=2100),
    db: Session = Depends(get_db)
):
    """Get all monthly summaries, optionally filtered by year"""
    return crud.get_monthly_summaries(db, skip=skip, limit=limit, year=year)

@router.post("/recalculate/{month}/{year}", response_model=MonthlySummaryResponse)
def recalculate_monthly_summary(
    month: int = Path(..., ge=1, le=12),
    year: int = Path(..., ge=2000, le=2100),
    db: Session = Depends(get_db)
):
    """Manually recalculate monthly summary"""
    return crud.calculate_monthly_summary(db, month, year)
