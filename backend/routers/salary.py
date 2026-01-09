from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from database import get_db
from schemas import SalaryCreate, SalaryUpdate, SalaryResponse
import crud

router = APIRouter(prefix="/salary", tags=["salary"])

@router.post("/", response_model=SalaryResponse, status_code=201)
def create_salary(salary: SalaryCreate, db: Session = Depends(get_db)):
    """Create a new salary record with deductions"""
    # Validate deduction categories exist
    for deduction in salary.deductions:
        category = crud.get_category(db, deduction.category_id)
        if not category:
            raise HTTPException(status_code=404, detail=f"Category {deduction.category_id} not found")
        if category.type != "deduction":
            raise HTTPException(status_code=400, detail=f"Category {category.name} is not a deduction category")
    
    return crud.create_salary(db, salary)

@router.get("/", response_model=List[SalaryResponse])
def read_salaries(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    month: Optional[int] = Query(None, ge=1, le=12),
    year: Optional[int] = Query(None, ge=2000, le=2100),
    db: Session = Depends(get_db)
):
    """Get all salary records, optionally filtered by month and year"""
    return crud.get_salaries(db, skip=skip, limit=limit, month=month, year=year)

@router.get("/{salary_id}", response_model=SalaryResponse)
def read_salary(salary_id: int, db: Session = Depends(get_db)):
    """Get a specific salary record by ID"""
    salary = crud.get_salary(db, salary_id)
    if not salary:
        raise HTTPException(status_code=404, detail="Salary not found")
    return salary

@router.put("/{salary_id}", response_model=SalaryResponse)
def update_salary(
    salary_id: int,
    salary_update: SalaryUpdate,
    db: Session = Depends(get_db)
):
    """Update a salary record"""
    if salary_update.deductions is not None:
        # Validate deduction categories exist
        for deduction in salary_update.deductions:
            category = crud.get_category(db, deduction.category_id)
            if not category:
                raise HTTPException(status_code=404, detail=f"Category {deduction.category_id} not found")
            if category.type != "deduction":
                raise HTTPException(status_code=400, detail=f"Category {category.name} is not a deduction category")
    
    salary = crud.update_salary(db, salary_id, salary_update)
    if not salary:
        raise HTTPException(status_code=404, detail="Salary not found")
    return salary

@router.delete("/{salary_id}", status_code=204)
def delete_salary(salary_id: int, db: Session = Depends(get_db)):
    """Delete a salary record"""
    salary = crud.delete_salary(db, salary_id)
    if not salary:
        raise HTTPException(status_code=404, detail="Salary not found")
    return None
