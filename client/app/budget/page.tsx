'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { SalaryComputationResponse, BudgetAnalysisResponse } from '@/lib/api';
import { computationApi } from '@/lib/api';
import { storage } from '@/lib/storage';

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
  const [aiAnalysis, setAiAnalysis] = useState<BudgetAnalysisResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Load data from localStorage on mount
  useEffect(() => {
    // Try to load from localStorage first (persistent storage)
    const storedSalary = storage.getSalaryResult();
    if (storedSalary) {
      setSalaryResult(storedSalary);
    } else {
      // Fallback to sessionStorage for backward compatibility
      const sessionStored = sessionStorage.getItem('salaryResult');
      if (sessionStored) {
        try {
          const result = JSON.parse(sessionStored);
          setSalaryResult(result);
          // Migrate to localStorage
          storage.saveSalaryResult(result);
        } catch (e) {
          console.error('Failed to parse salary result');
          router.push('/');
        }
      } else {
        // No salary result found, redirect to home
        router.push('/');
      }
    }

    // Load expenses from localStorage
    const storedExpenses = storage.getBudgetExpenses();
    if (storedExpenses && storedExpenses.length > 0) {
      setExpenses(storedExpenses);
    }

    // Load budget summary from localStorage
    const storedSummary = storage.getBudgetSummary();
    if (storedSummary) {
      setBudgetSummary(storedSummary);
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

    const updatedExpenses = [...expenses, newExpense];
    setExpenses(updatedExpenses);
    // Save to localStorage
    storage.saveBudgetExpenses(updatedExpenses);
    setExpenseName('');
    setExpenseAmount('');
  };

  const handleRemoveExpense = (id: string) => {
    const updatedExpenses = expenses.filter(exp => exp.id !== id);
    setExpenses(updatedExpenses);
    // Save to localStorage
    storage.saveBudgetExpenses(updatedExpenses);
    if (budgetSummary) {
      setBudgetSummary(null);
      storage.clearBudgetSummary();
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

    const summary = {
      netPay,
      expenses: expenses,
      totalExpenses,
      savings,
      savingsRate,
      recommendation: getRecommendation(savingsRate, totalExpenses, netPay),
    };

    setBudgetSummary(summary);
    // Save to localStorage
    storage.saveBudgetSummary(summary);
    // Clear previous AI analysis
    setAiAnalysis(null);
    setAiError(null);
  };

  const handleGetAiAnalysis = async () => {
    if (!budgetSummary || !salaryResult) {
      return;
    }

    setAiLoading(true);
    setAiError(null);

    try {
      const analysis = await computationApi.analyzeBudget({
        net_pay: budgetSummary.netPay,
        expenses: budgetSummary.expenses.map((exp: Expense) => ({
          name: exp.name,
          amount: exp.amount,
        })),
        total_expenses: budgetSummary.totalExpenses,
        savings: budgetSummary.savings,
        savings_rate: budgetSummary.savingsRate,
      });

      setAiAnalysis(analysis);
    } catch (err: any) {
      console.error('Failed to get AI analysis:', err);
      setAiError(err.response?.data?.detail || 'Failed to get AI analysis. Please try again.');
    } finally {
      setAiLoading(false);
    }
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

                {/* AI Analysis Section */}
                <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-6 rounded-xl border-2 border-indigo-200">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-bold text-xl text-gray-900 flex items-center">
                      <svg className="w-6 h-6 mr-2 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                      </svg>
                      AI Budget Advisor
                    </h4>
                    {!aiAnalysis && !aiLoading && (
                      <button
                        onClick={handleGetAiAnalysis}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium text-sm"
                      >
                        Get AI Analysis
                      </button>
                    )}
                  </div>

                  {aiLoading && (
                    <div className="text-center py-8">
                      <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                      <p className="mt-4 text-gray-600">Analyzing your budget with AI...</p>
                    </div>
                  )}

                  {aiError && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-red-800 text-sm">{aiError}</p>
                      <button
                        onClick={handleGetAiAnalysis}
                        className="mt-2 text-red-600 hover:text-red-700 text-sm font-medium underline"
                      >
                        Try again
                      </button>
                    </div>
                  )}

                  {aiAnalysis && (
                    <div className="space-y-6 animate-fadeIn">
                      {/* Assessment */}
                      <div className="bg-white p-4 rounded-lg border border-indigo-100">
                        <h5 className="font-semibold text-gray-900 mb-2">Budget Assessment</h5>
                        <p className="text-gray-700 leading-relaxed">{aiAnalysis.assessment}</p>
                      </div>

                      {/* Recommendations */}
                      <div className="bg-white p-4 rounded-lg border border-indigo-100">
                        <h5 className="font-semibold text-gray-900 mb-3">Recommendations</h5>
                        <ul className="space-y-2">
                          {aiAnalysis.recommendations.map((rec, index) => (
                            <li key={index} className="flex items-start">
                              <span className="text-indigo-600 mr-2">•</span>
                              <span className="text-gray-700">{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Expense Questions */}
                      <div className="bg-white p-4 rounded-lg border border-indigo-100">
                        <h5 className="font-semibold text-gray-900 mb-3">Expenses You Might Have Forgotten</h5>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {aiAnalysis.expense_questions.map((question, index) => (
                            <div key={index} className="flex items-start p-2 bg-purple-50 rounded-lg">
                              <svg className="w-4 h-4 text-purple-600 mr-2 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <span className="text-sm text-gray-700">{question}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <button
                        onClick={handleGetAiAnalysis}
                        className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium text-sm"
                      >
                        Refresh Analysis
                      </button>
                    </div>
                  )}

                  {!aiAnalysis && !aiLoading && !aiError && (
                    <p className="text-gray-600 text-sm">
                      Get personalized budget advice and suggestions for expenses you might have forgotten.
                    </p>
                  )}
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
