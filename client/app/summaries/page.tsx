'use client';

import { useEffect, useState } from 'react';
import { summariesApi } from '@/lib/api';
import type { MonthlySummary } from '@/types';

export default function SummariesPage() {
  const [summaries, setSummaries] = useState<MonthlySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterYear, setFilterYear] = useState<number | undefined>();

  const fetchSummaries = async () => {
    try {
      setLoading(true);
      const data = await summariesApi.getAll(filterYear);
      setSummaries(data);
    } catch (error) {
      console.error('Failed to fetch summaries:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummaries();
  }, [filterYear]);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => currentYear - i);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Monthly Summaries</h1>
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

      {loading ? (
        <div className="text-center py-8">Loading...</div>
      ) : summaries.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
          No summaries found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {summaries.map((summary) => (
            <div key={summary.id} className="bg-white rounded-lg shadow p-6">
              <h3 className="text-xl font-semibold mb-4">
                {monthNames[summary.month - 1]} {summary.year}
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Income:</span>
                  <span className="font-medium text-green-600">
                    ${summary.total_income.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Expenses:</span>
                  <span className="font-medium text-red-600">
                    ${summary.total_expenses.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Net Income:</span>
                  <span className="font-medium text-blue-600">
                    ${summary.net_income.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between border-t pt-3">
                  <span className="font-semibold">Savings:</span>
                  <span className="font-bold text-purple-600">
                    ${summary.savings.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
