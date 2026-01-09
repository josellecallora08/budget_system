from pydantic import BaseModel, Field
from typing import Optional, List, Literal
from datetime import date, datetime

# Category Schemas
class CategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    type: Literal["deduction", "expense", "income"]

class CategoryCreate(CategoryBase):
    pass

class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    type: Optional[Literal["deduction", "expense", "income"]] = None

class CategoryResponse(CategoryBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

# Salary Deduction Schemas
class SalaryDeductionBase(BaseModel):
    category_id: int
    amount: float = Field(..., gt=0)

class SalaryDeductionCreate(SalaryDeductionBase):
    pass

class SalaryDeductionResponse(SalaryDeductionBase):
    id: int
    salary_id: int
    created_at: datetime
    category: CategoryResponse
    
    class Config:
        from_attributes = True

# Salary Schemas
class SalaryBase(BaseModel):
    gross_salary: float = Field(..., gt=0)
    month: int = Field(..., ge=1, le=12)
    year: int = Field(..., ge=2000, le=2100)
    date: date

class SalaryCreate(SalaryBase):
    deductions: List[SalaryDeductionCreate] = []

class SalaryUpdate(BaseModel):
    gross_salary: Optional[float] = Field(None, gt=0)
    month: Optional[int] = Field(None, ge=1, le=12)
    year: Optional[int] = Field(None, ge=2000, le=2100)
    date: Optional[date] = None
    deductions: Optional[List[SalaryDeductionCreate]] = None

class SalaryResponse(SalaryBase):
    id: int
    net_pay: float
    total_deductions: float
    deductions: List[SalaryDeductionResponse] = []
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

# Expense Schemas
class ExpenseBase(BaseModel):
    amount: float = Field(..., gt=0)
    description: Optional[str] = None
    category_id: int
    date: date

class ExpenseCreate(ExpenseBase):
    pass

class ExpenseUpdate(BaseModel):
    amount: Optional[float] = Field(None, gt=0)
    description: Optional[str] = None
    category_id: Optional[int] = None
    date: Optional[date] = None

class ExpenseResponse(ExpenseBase):
    id: int
    month: int
    year: int
    category: CategoryResponse
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

# Monthly Summary Schemas
class MonthlySummaryBase(BaseModel):
    month: int = Field(..., ge=1, le=12)
    year: int = Field(..., ge=2000, le=2100)

class MonthlySummaryResponse(MonthlySummaryBase):
    id: int
    total_income: float
    total_expenses: float
    net_income: float
    savings: float
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

# Chart Data Schemas
class ChartDataPoint(BaseModel):
    label: str
    value: float

class ExpenseByCategoryChart(BaseModel):
    category: str
    total: float

class MonthlyTrendChart(BaseModel):
    month: int
    year: int
    income: float
    expenses: float
    savings: float

# Salary Computation Schemas (TRAIN Law)
class SalaryComputationRequest(BaseModel):
    gross_salary: float = Field(..., gt=0, description="Monthly gross salary")
    additional_deductions: float = Field(0.0, ge=0, description="Additional deductions (loans, etc.)")

class SalaryComputationResponse(BaseModel):
    gross_salary: float
    sss_contribution: float
    philhealth_contribution: float
    pagibig_contribution: float
    additional_deductions: float
    total_mandatory_benefits: float
    taxable_income: float
    income_tax: float
    total_deductions: float
    net_pay: float
    
    class Config:
        from_attributes = True
