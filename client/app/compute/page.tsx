'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { computationApi } from '@/lib/api';
import type { SalaryComputationResponse } from '@/lib/api';
import { storage } from '@/lib/storage';

export default function ComputePage() {
  const router = useRouter();
  const [grossSalary, setGrossSalary] = useState('');
  const [result, setResult] = useState<SalaryComputationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentFrequency, setPaymentFrequency] = useState<'monthly' | 'semi-monthly' | 'bi-weekly'>('monthly')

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
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">Salary Calculator</h1>
        <p className="text-gray-600">Calculate your net salary (Philippines - TRAIN Law)</p>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-8">
        <form onSubmit={handleComputeSalary} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Payment Frequency
            </label>
            <select
              value={paymentFrequency}
              onChange={(e) => setPaymentFrequency(e.target.value as 'monthly' | 'semi-monthly' | 'bi-weekly')}
              className="w-full px-4 py-3 text-lg border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="monthly">Monthly (12 pay periods/year)</option>
              <option value="semi-monthly">Semi-Monthly (24 pay periods/year)</option>
              <option value="bi-weekly">Bi-Weekly (26 pay periods/year)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Gross Salary ({paymentFrequency === 'monthly' ? 'Monthly' : paymentFrequency === 'semi-monthly' ? 'Per Pay Period (Semi-Monthly)' : 'Per Pay Period (Bi-Weekly)'}) (₱)
            </label>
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
              placeholder={paymentFrequency === 'monthly' ? "30000" : paymentFrequency === 'semi-monthly' ? "15000" : "13846"}
              className="w-full px-4 py-3 text-lg border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700 disabled:opacity-50 text-lg font-semibold transition-colors"
          >
            {loading ? 'Calculating...' : 'Calculate Net Salary'}
          </button>
        </form>

        {error && (
          <div className="mt-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        {result && (
          <div className="mt-8 space-y-6">
            <div className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border-2 border-blue-200">
              <div className="grid grid-cols-2 gap-6 mb-6">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Gross Salary</p>
                  <p className="text-3xl font-bold text-gray-900">
                    ₱{result.gross_salary.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Net Pay</p>
                  <p className="text-3xl font-bold text-green-600">
                    ₱{result.net_pay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between py-2 border-b border-blue-200">
                  <span className="text-gray-600">SSS Contribution</span>
                  <span className="font-medium">₱{result.sss_contribution.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-blue-200">
                  <span className="text-gray-600">PhilHealth Contribution</span>
                  <span className="font-medium">₱{result.philhealth_contribution.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-blue-200">
                  <span className="text-gray-600">Pag-IBIG Contribution</span>
                  <span className="font-medium">₱{result.pagibig_contribution.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-blue-200">
                  <span className="text-gray-600">Income Tax (TRAIN Law)</span>
                  <span className="font-medium text-red-600">₱{result.income_tax.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between pt-3 font-bold text-lg border-t-2 border-blue-300">
                  <span>Total Deductions</span>
                  <span className="text-red-600">₱{result.total_deductions.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

            <div className="bg-green-50 border-2 border-green-200 rounded-lg p-6 text-center">
              <h3 className="text-xl font-semibold text-gray-800 mb-2">Ready for Budget Planning?</h3>
              <p className="text-gray-600 mb-4">Calculate your budget summary with expenses and savings recommendations</p>
              <button
                onClick={handleGoToBudget}
                className="w-full bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 text-lg font-semibold transition-colors"
              >
                Go to Budget Summary →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
