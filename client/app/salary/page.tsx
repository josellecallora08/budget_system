'use client';

import { useEffect, useState } from 'react';
import { salaryApi, categoriesApi } from '@/lib/api';
import type { Salary, Category } from '@/types';
import SalaryForm from '@/components/SalaryForm';
import SalaryList from '@/components/SalaryList';

export default function SalaryPage() {
  const [salaries, setSalaries] = useState<Salary[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingSalary, setEditingSalary] = useState<Salary | null>(null);
  const [filterMonth, setFilterMonth] = useState<number | undefined>();
  const [filterYear, setFilterYear] = useState<number | undefined>();

  const fetchSalaries = async () => {
    try {
      setLoading(true);
      const data = await salaryApi.getAll(filterMonth, filterYear);
      setSalaries(data);
    } catch (error) {
      console.error('Failed to fetch salaries:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const data = await categoriesApi.getAll('deduction');
      setCategories(data);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  useEffect(() => {
    fetchSalaries();
    fetchCategories();
  }, [filterMonth, filterYear]);

  const handleCreate = () => {
    setEditingSalary(null);
    setShowForm(true);
  };

  const handleEdit = (salary: Salary) => {
    setEditingSalary(salary);
    setShowForm(true);
  };

  const handleSave = async () => {
    await fetchSalaries();
    setShowForm(false);
    setEditingSalary(null);
  };

  const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete this salary record?')) {
      try {
        await salaryApi.delete(id);
        await fetchSalaries();
      } catch (error) {
        console.error('Failed to delete salary:', error);
        alert('Failed to delete salary record.');
      }
    }
  };

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => currentYear - i);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Salary Management</h1>
        <button
          onClick={handleCreate}
          className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
        >
          Add Salary
        </button>
      </div>

      <div className="flex space-x-4">
        <select
          value={filterMonth || ''}
          onChange={(e) => setFilterMonth(e.target.value ? parseInt(e.target.value) : undefined)}
          className="px-4 py-2 border border-gray-300 rounded-lg"
        >
          <option value="">All Months</option>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
            <option key={month} value={month}>
              {new Date(2000, month - 1).toLocaleString('default', { month: 'long' })}
            </option>
          ))}
        </select>
        <select
          value={filterYear || ''}
          onChange={(e) => setFilterYear(e.target.value ? parseInt(e.target.value) : undefined)}
          className="px-4 py-2 border border-gray-300 rounded-lg"
        >
          <option value="">All Years</option>
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </div>

      {showForm && (
        <SalaryForm
          salary={editingSalary}
          categories={categories}
          onSave={handleSave}
          onCancel={() => {
            setShowForm(false);
            setEditingSalary(null);
          }}
        />
      )}

      {loading ? (
        <div className="text-center py-8">Loading...</div>
      ) : (
        <SalaryList salaries={salaries} onEdit={handleEdit} onDelete={handleDelete} />
      )}
    </div>
  );
}
