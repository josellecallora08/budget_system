// Type definitions matching the FastAPI backend schemas

export type CategoryType = 'deduction' | 'expense' | 'income';

export interface Category {
  id: number;
  name: string;
  description?: string;
  type: CategoryType;
  created_at: string;
  updated_at?: string;
}

export interface CategoryCreate {
  name: string;
  description?: string;
  type: CategoryType;
}

export interface CategoryUpdate {
  name?: string;
  description?: string;
  type?: CategoryType;
}

export interface SalaryDeduction {
  id: number;
  salary_id: number;
  category_id: number;
  amount: number;
  created_at: string;
  category?: Category;
}

export interface SalaryDeductionCreate {
  category_id: number;
  amount: number;
}

export interface Salary {
  id: number;
  gross_salary: number;
  month: number;
  year: number;
  date: string;
  net_pay: number;
  total_deductions: number;
  deductions: SalaryDeduction[];
  created_at: string;
  updated_at?: string;
}

export interface SalaryCreate {
  gross_salary: number;
  month: number;
  year: number;
  date: string;
  deductions: SalaryDeductionCreate[];
}

export interface SalaryUpdate {
  gross_salary?: number;
  month?: number;
  year?: number;
  date?: string;
  deductions?: SalaryDeductionCreate[];
}

export interface Expense {
  id: number;
  amount: number;
  description?: string;
  category_id: number;
  date: string;
  month: number;
  year: number;
  category: Category;
  created_at: string;
  updated_at?: string;
}

export interface ExpenseCreate {
  amount: number;
  description?: string;
  category_id: number;
  date: string;
}

export interface ExpenseUpdate {
  amount?: number;
  description?: string;
  category_id?: number;
  date?: string;
}

export interface MonthlySummary {
  id: number;
  month: number;
  year: number;
  total_income: number;
  total_expenses: number;
  net_income: number;
  savings: number;
  created_at: string;
  updated_at?: string;
}

export interface ExpenseByCategoryChart {
  category: string;
  total: number;
}

export interface MonthlyTrendChart {
  month: number;
  year: number;
  income: number;
  expenses: number;
  savings: number;
}

export interface ChartDataPoint {
  label: string;
  value: number;
}
