'use client';

import { useState, useEffect } from 'react';
import { salaryApi } from '@/lib/api';
import type { Salary, Category, SalaryDeductionCreate } from '@/types';
import { format } from 'date-fns';

interface SalaryFormProps {
  salary?: Salary | null;
  categories: Category[];
  onSave: () => void;
  onCancel: () => void;
}

export default function SalaryForm({ salary, categories, onSave, onCancel }: SalaryFormProps) {
  const [grossSalary, setGrossSalary] = useState('');
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [deductions, setDeductions] = useState<SalaryDeductionCreate[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (salary) {
      setGrossSalary(salary.gross_salary.toString());
      setMonth(salary.month);
      setYear(salary.year);
      setDate(salary.date);
      setDeductions(
        salary.deductions.map((d) => ({
          category_id: d.category_id,
          amount: d.amount,
        }))
      );
    }
  }, [salary]);

  const addDeduction = () => {
    setDeductions([...deductions, { category_id: categories[0]?.id || 0, amount: 0 }]);
  };

  const removeDeduction = (index: number) => {
    setDeductions(deductions.filter((_, i) => i !== index));
  };

  const updateDeduction = (index: number, field: 'category_id' | 'amount', value: number) => {
    const updated = [...deductions];
    updated[index] = { ...updated[index], [field]: value };
    setDeductions(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const salaryData = {
        gross_salary: parseFloat(grossSalary),
        month,
        year,
        date,
        deductions: deductions.filter((d) => d.category_id > 0 && d.amount > 0),
      };

      if (salary) {
        await salaryApi.update(salary.id, salaryData);
      } else {
        await salaryApi.create(salaryData);
      }
      onSave();
    } catch (error: any) {
      alert(error.response?.data?.detail || 'Failed to save salary');
    } finally {
      setLoading(false);
    }
  };

  const totalDeductions = deductions.reduce((sum, d) => sum + d.amount, 0);
  const netPay = parseFloat(grossSalary) - totalDeductions;

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-semibold mb-4">
        {salary ? 'Edit Salary' : 'Create Salary'}
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Gross Salary *
            </label>
            <input
              type="number"
              step="0.01"
              value={grossSalary}
              onChange={(e) => setGrossSalary(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Month *</label>
            <select
              value={month}
              onChange={(e) => setMonth(parseInt(e.target.value))}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {new Date(2000, m - 1).toLocaleString('default', { month: 'long' })}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Year *</label>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value))}
              required
              min="2000"
              max="2100"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="block text-sm font-medium text-gray-700">Deductions</label>
            <button
              type="button"
              onClick={addDeduction}
              className="text-sm text-primary-600 hover:text-primary-700"
            >
              + Add Deduction
            </button>
          </div>
          {deductions.map((deduction, index) => (
            <div key={index} className="flex space-x-2 mb-2">
              <select
                value={deduction.category_id}
                onChange={(e) =>
                  updateDeduction(index, 'category_id', parseInt(e.target.value))
                }
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="0">Select Category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.01"
                value={deduction.amount}
                onChange={(e) =>
                  updateDeduction(index, 'amount', parseFloat(e.target.value) || 0)
                }
                placeholder="Amount"
                className="w-32 px-3 py-2 border border-gray-300 rounded-md"
              />
              <button
                type="button"
                onClick={() => removeDeduction(index)}
                className="px-3 py-2 bg-red-100 text-red-700 rounded-md hover:bg-red-200"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        {grossSalary && (
          <div className="bg-gray-50 p-4 rounded-md">
            <div className="flex justify-between mb-2">
              <span className="font-medium">Gross Salary:</span>
              <span>${parseFloat(grossSalary || '0').toFixed(2)}</span>
            </div>
            <div className="flex justify-between mb-2">
              <span className="font-medium">Total Deductions:</span>
              <span>${totalDeductions.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold border-t pt-2">
              <span>Net Pay:</span>
              <span className="text-green-600">${netPay.toFixed(2)}</span>
            </div>
          </div>
        )}

        <div className="flex space-x-3">
          <button
            type="submit"
            disabled={loading}
            className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Save'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
