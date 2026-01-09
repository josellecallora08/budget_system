'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { SalaryComputationResponse } from '@/lib/api';

interface Expense {
  id: string;
  name: string;
  amount: number;
}

export default function BudgetPage() {
  const router = useRouter();
  const [salaryResult, setSalaryResult] = useState<SalaryComputationResponse | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [expenseName, setExpenseName] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [budgetSummary, setBudgetSummary] = useState<any>(null);

  useEffect(() => {
    const stored = sessionStorage.getItem('salaryResult');
    if (stored) {
      try {
        const result = JSON.parse(stored);
        setSalaryResult(result);
      } catch (e) {
        console.error('Failed to parse salary result');
        router.push('/');
      }
    } else {
      router.push('/');
    }
  }, [router]);

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseName.trim() || !expenseAmount || parseFloat(expenseAmount) <= 0) {
      alert('Please enter a valid expense name and amount');
      return;
    }

    const newExpense: Expense = {
      id: Date.now().toString(),
      name: expenseName.trim(),
      amount: parseFloat(expenseAmount),
    };

    setExpenses([...expenses, newExpense]);
    setExpenseName('');
    setExpenseAmount('');
  };

  const handleRemoveExpense = (id: string) => {
    setExpenses(expenses.filter(exp => exp.id !== id));
    if (budgetSummary) {
      setBudgetSummary(null);
    }
  };

  const handleCalculateBudget = () => {
    if (!salaryResult || expenses.length === 0) {
      alert('Please add at least one expense');
      return;
    }

    const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const netPay = salaryResult.net_pay;
    const savings = netPay - totalExpenses;
    const savingsRate = (savings / netPay) * 100;

    setBudgetSummary({
      netPay,
      expenses: expenses,
      totalExpenses,
      savings,
      savingsRate,
      recommendation: getRecommendation(savingsRate, totalExpenses, netPay),
    });
  };

  const getRecommendation = (savingsRate: number, expenses: number, netPay: number) => {
    if (savingsRate < 0) {
      return {
        status: 'danger',
        message: 'You are spending more than your net pay!',
        advice: 'Reduce expenses immediately to avoid debt.',
      };
    } else if (savingsRate < 10) {
      return {
        status: 'warning',
        message: 'Low savings rate',
        advice: 'Try to save at least 20% of your income. Consider reducing non-essential expenses.',
      };
    } else if (savingsRate < 20) {
      return {
        status: 'info',
        message: 'Moderate savings rate',
        advice: 'Good start! Aim to increase savings to 20-30% for better financial security.',
      };
    } else if (savingsRate < 30) {
      return {
        status: 'success',
        message: 'Good savings rate',
        advice: 'Excellent! You are on track. Consider investing your savings for growth.',
      };
    } else {
      return {
        status: 'success',
        message: 'Excellent savings rate',
        advice: 'Outstanding! You have strong financial discipline. Consider long-term investments.',
      };
    }
  };

  const totalExpensesSoFar = expenses.reduce((sum, exp) => sum + exp.amount, 0);

  if (!salaryResult) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="max-w-5xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-green-600 to-emerald-600 rounded-2xl shadow-lg mb-6">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <h1 className="text-5xl font-extrabold text-gray-900 mb-4 bg-clip-text text-transparent bg-gradient-to-r from-green-600 to-emerald-600">
            Budget Summary
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Plan your monthly budget and track your expenses
          </p>
        </div>

        {/* Net Pay Card */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6 border border-gray-100">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Your Net Pay</p>
              <p className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
                ₱{salaryResult.net_pay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <button
              onClick={() => router.push('/')}
              className="px-4 py-2 text-sm font-semibold text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
            >
              Recalculate Salary
            </button>
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-100">
          <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-8 py-6">
            <h2 className="text-2xl font-bold text-white">Add Monthly Expenses</h2>
            <p className="text-green-100 mt-1">List all your monthly expenses</p>
          </div>

          <div className="p-8">
            {/* Add Expense Form */}
            <form onSubmit={handleAddExpense} className="mb-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-1">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Expense Name
                  </label>
                  <input
                    type="text"
                    value={expenseName}
                    onChange={(e) => setExpenseName(e.target.value)}
                    placeholder="e.g., Rent, Food, Transportation"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white"
                  />
                </div>
                <div className="md:col-span-1">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Amount (₱)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white"
                  />
                </div>
                <div className="md:col-span-1 flex items-end">
                  <button
                    type="submit"
                    className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white px-4 py-3 rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all transform hover:scale-[1.02] font-semibold shadow-lg"
                  >
                    Add Expense
                  </button>
                </div>
              </div>
            </form>

            {/* Expenses List */}
            {expenses.length > 0 && (
              <div className="mb-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-bold text-gray-900">Your Expenses</h3>
                  <div className="text-sm text-gray-600">
                    Total: <span className="font-bold text-xl text-red-600">
                      ₱{totalExpensesSoFar.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  {expenses.map((expense) => (
                    <div
                      key={expense.id}
                      className="flex justify-between items-center p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl border border-gray-200 hover:shadow-md transition-all"
                    >
                      <div className="flex items-center flex-1">
                        <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                        <p className="font-semibold text-gray-900">{expense.name}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-bold text-gray-700">
                          ₱{expense.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                        <button
                          onClick={() => handleRemoveExpense(expense.id)}
                          className="text-red-600 hover:text-red-700 font-medium px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Calculate Button */}
            {expenses.length > 0 && (
              <button
                onClick={handleCalculateBudget}
                className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-4 rounded-xl hover:from-green-700 hover:to-emerald-700 text-lg font-semibold transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-lg hover:shadow-xl mb-6"
              >
                Calculate Budget Summary
              </button>
            )}

            {expenses.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <p className="text-lg">Add your monthly expenses to get started</p>
              </div>
            )}

            {/* Budget Summary Results */}
            {budgetSummary && (
              <div className="mt-8 space-y-6 border-t pt-8 animate-fadeIn">
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200">
                    <p className="text-sm font-medium text-gray-600 mb-2">Net Pay</p>
                    <p className="text-2xl font-bold text-blue-600">
                      ₱{budgetSummary.netPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-red-50 to-red-100 p-6 rounded-xl border border-red-200">
                    <p className="text-sm font-medium text-gray-600 mb-2">Total Expenses</p>
                    <p className="text-2xl font-bold text-red-600">
                      ₱{budgetSummary.totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-green-50 to-emerald-100 p-6 rounded-xl border border-green-200">
                    <p className="text-sm font-medium text-gray-600 mb-2">Savings</p>
                    <p className="text-2xl font-bold text-green-600">
                      ₱{budgetSummary.savings.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-6 rounded-xl border border-gray-200">
                  <div className="flex justify-between items-center mb-3">
                    <span className="font-semibold text-gray-700">Savings Rate</span>
                    <span className={`text-3xl font-bold ${
                      budgetSummary.savingsRate >= 20 ? 'text-green-600' :
                      budgetSummary.savingsRate >= 10 ? 'text-yellow-600' :
                      budgetSummary.savingsRate >= 0 ? 'text-orange-600' : 'text-red-600'
                    }`}>
                      {budgetSummary.savingsRate.toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className={`h-4 rounded-full transition-all ${
                        budgetSummary.savingsRate >= 20 ? 'bg-green-600' :
                        budgetSummary.savingsRate >= 10 ? 'bg-yellow-600' :
                        budgetSummary.savingsRate >= 0 ? 'bg-orange-600' : 'bg-red-600'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, budgetSummary.savingsRate))}%` }}
                    ></div>
                  </div>
                </div>

                {/* Expense Breakdown */}
                <div className="bg-white border-2 border-gray-200 rounded-xl p-6">
                  <h3 className="font-bold text-lg mb-4 text-gray-900">Expense Breakdown</h3>
                  <div className="space-y-3">
                    {budgetSummary.expenses.map((exp: Expense) => (
                      <div key={exp.id} className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-gray-700 font-medium">{exp.name}</span>
                        <span className="font-semibold text-gray-900">₱{exp.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    ))}
                    <div className="flex justify-between font-bold pt-3 border-t-2 border-gray-300">
                      <span className="text-lg">Total</span>
                      <span className="text-xl text-red-600">₱{budgetSummary.totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                </div>

                <div className={`p-6 rounded-xl border-2 ${
                  budgetSummary.recommendation.status === 'danger' ? 'bg-red-50 border-red-300' :
                  budgetSummary.recommendation.status === 'warning' ? 'bg-yellow-50 border-yellow-300' :
                  budgetSummary.recommendation.status === 'info' ? 'bg-blue-50 border-blue-300' :
                  'bg-green-50 border-green-300'
                }`}>
                  <h4 className="font-bold text-xl mb-2">{budgetSummary.recommendation.message}</h4>
                  <p className="text-gray-700">{budgetSummary.recommendation.advice}</p>
                </div>

                <div className="bg-gradient-to-r from-purple-50 via-pink-50 to-indigo-50 p-6 rounded-xl border border-purple-200">
                  <h4 className="font-bold text-lg mb-4 text-gray-900">Recommended Budget Allocation</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center py-2">
                      <span className="text-gray-700">Essential Expenses (50-60%)</span>
                      <span className="font-semibold text-gray-900">
                        ₱{(budgetSummary.netPay * 0.55).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                      <span className="text-gray-700">Savings & Investments (20-30%)</span>
                      <span className="font-semibold text-green-600">
                        ₱{(budgetSummary.netPay * 0.25).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                      <span className="text-gray-700">Discretionary Spending (10-20%)</span>
                      <span className="font-semibold text-gray-900">
                        ₱{(budgetSummary.netPay * 0.15).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                      <span className="text-gray-700">Emergency Fund (5-10%)</span>
                      <span className="font-semibold text-blue-600">
                        ₱{(budgetSummary.netPay * 0.05).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
