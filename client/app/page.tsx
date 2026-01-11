'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { computationApi } from '@/lib/api';
import type { SalaryComputationResponse } from '@/lib/api';
import { storage } from '@/lib/storage';

export default function Home() {
  const router = useRouter();
  const [grossSalary, setGrossSalary] = useState('');
  const [paymentFrequency, setPaymentFrequency] = useState<'monthly' | 'semi-monthly' | 'bi-weekly'>('monthly');
  const [result, setResult] = useState<SalaryComputationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load saved data from localStorage on mount
  useEffect(() => {
    const savedSalary = storage.getGrossSalary();
    if (savedSalary) {
      setGrossSalary(savedSalary);
    }

    const savedResult = storage.getSalaryResult();
    if (savedResult) {
      setResult(savedResult);
    }
  }, []);

  const handleComputeSalary = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const computation = await computationApi.computeSalary({
        gross_salary: parseFloat(grossSalary),
        payment_frequency: paymentFrequency,
        additional_deductions: 0,
      });
      setResult(computation);
      // Save to localStorage
      storage.saveSalaryResult(computation);
      storage.saveGrossSalary(grossSalary);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to compute salary');
    } finally {
      setLoading(false);
    }
  };

  const handleGoToBudget = () => {
    if (result) {
      // Save to localStorage (already saved in handleComputeSalary, but ensure it's saved)
      storage.saveSalaryResult(result);
      router.push('/budget');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl shadow-lg mb-6">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 className="text-5xl font-extrabold text-gray-900 mb-4 bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
            Salary Calculator
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Calculate your net salary with TRAIN Law compliance for the Philippines
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-100">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-6">
            <h2 className="text-2xl font-bold text-white">Enter Your Details</h2>
            <p className="text-blue-100 mt-1">Get accurate net pay calculation</p>
          </div>

          <div className="p-8">
            <form onSubmit={handleComputeSalary} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Monthly Gross Salary
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <span className="text-gray-500 text-lg font-medium">₱</span>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    value={grossSalary}
                    onChange={(e) => {
                      setGrossSalary(e.target.value);
                      // Save to localStorage as user types
                      storage.saveGrossSalary(e.target.value);
                    }}
                    required
                    placeholder="30,000"
                    className="w-full pl-10 pr-4 py-4 text-lg border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-gray-50 hover:bg-white"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-2 ml-1">Enter your monthly gross salary before deductions</p>
              </div>
              
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-4 rounded-xl hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-lg font-semibold transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-lg hover:shadow-xl"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Calculating...
                  </span>
                ) : (
                  'Calculate Net Salary'
                )}
              </button>
            </form>

            {error && (
              <div className="mt-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                </div>
              </div>
            )}

            {result && (
              <div className="mt-8 space-y-6 animate-fadeIn">
                {/* Summary Cards */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-6 rounded-xl border border-gray-200">
                    <p className="text-sm font-medium text-gray-600 mb-2">Gross Salary</p>
                    <p className="text-3xl font-bold text-gray-900">
                      ₱{result.gross_salary.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-xl border border-green-200">
                    <p className="text-sm font-medium text-gray-600 mb-2">Net Pay</p>
                    <p className="text-3xl font-bold text-green-600">
                      ₱{result.net_pay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>

                {/* Deductions Breakdown */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100">
                  <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                    <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Deductions Breakdown
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center py-3 border-b border-blue-200">
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                        <span className="text-gray-700 font-medium">SSS Contribution</span>
                      </div>
                      <span className="font-semibold text-gray-900">₱{result.sss_contribution.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between items-center py-3 border-b border-blue-200">
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-indigo-500 rounded-full mr-3"></div>
                        <span className="text-gray-700 font-medium">PhilHealth Contribution</span>
                      </div>
                      <span className="font-semibold text-gray-900">₱{result.philhealth_contribution.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between items-center py-3 border-b border-blue-200">
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-purple-500 rounded-full mr-3"></div>
                        <span className="text-gray-700 font-medium">Pag-IBIG Contribution</span>
                      </div>
                      <span className="font-semibold text-gray-900">₱{result.pagibig_contribution.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between items-center py-3 border-b border-blue-200">
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-red-500 rounded-full mr-3"></div>
                        <span className="text-gray-700 font-medium">Income Tax (TRAIN Law)</span>
                      </div>
                      <span className="font-semibold text-red-600">₱{result.income_tax.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between items-center pt-4 border-t-2 border-blue-300">
                      <span className="text-lg font-bold text-gray-900">Total Deductions</span>
                      <span className="text-xl font-bold text-red-600">₱{result.total_deductions.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                </div>

                {/* CTA Button */}
                <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl p-6 text-center shadow-lg">
                  <div className="flex items-center justify-center mb-3">
                    <svg className="w-6 h-6 text-white mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                    <h3 className="text-xl font-bold text-white">Ready for Budget Planning?</h3>
                  </div>
                  <p className="text-green-50 mb-4">Calculate your budget summary with expenses and savings recommendations</p>
                  <button
                    onClick={handleGoToBudget}
                    className="bg-white text-green-600 px-8 py-3 rounded-xl hover:bg-gray-50 text-lg font-semibold transition-all transform hover:scale-105 shadow-lg"
                  >
                    Go to Budget Summary →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Info */}
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-500">
            Calculations based on TRAIN Law (Tax Reform for Acceleration and Inclusion) - Philippines 2024
          </p>
        </div>
      </div>
    </div>
  );
}
