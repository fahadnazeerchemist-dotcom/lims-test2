import React from 'react';
import { format } from 'date-fns';

interface DashboardProps {
  calculateMonthlyStats: (targetMonth: number, targetYear: number) => { total: number; tested: number; pending: number };
}

const Dashboard: React.FC<DashboardProps> = ({ calculateMonthlyStats }) => {
  const now = new Date();
  const thisMonthDate = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const monthBeforeLastDate = new Date(now.getFullYear(), now.getMonth() - 2, 1);

  const thisMonthStats = calculateMonthlyStats(thisMonthDate.getMonth(), thisMonthDate.getFullYear());
  const lastMonthStats = calculateMonthlyStats(lastMonthDate.getMonth(), lastMonthDate.getFullYear());
  const monthBeforeLastStats = calculateMonthlyStats(monthBeforeLastDate.getMonth(), monthBeforeLastDate.getFullYear());

  const renderSummaryCard = (titleDate: Date, stats: { total: number; tested: number; pending: number }) => (
    <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl shadow-lg p-6 border border-blue-200 transform transition-all duration-300 ease-in-out hover:scale-[1.01] hover:shadow-xl">
      <h3 className="text-xl font-extrabold text-blue-800 mb-4 border-b-2 border-blue-300 pb-2">
        {format(titleDate, 'MMM yyyy')}
      </h3>
      <ul className="list-none p-0 m-0 space-y-3 font-semibold">
        <li className="flex justify-between items-center text-base">
          <span className="text-gray-700">Total Samples</span>
          <span className="px-3 py-1 bg-gray-700 text-white rounded-md font-extrabold text-lg shadow-sm">
            {stats.total}
          </span>
        </li>
        <li className="flex justify-between items-center text-base">
          <span className="text-gray-700">Tested</span>
          <span className="px-3 py-1 bg-green-600 text-white rounded-md font-extrabold text-lg shadow-sm">
            {stats.tested}
          </span>
        </li>
        <li className="flex justify-between items-center text-base">
          <span className="text-gray-700">Pending</span>
          <span className="px-3 py-1 bg-yellow-500 text-gray-900 rounded-md font-extrabold text-lg shadow-sm">
            {stats.pending}
          </span>
        </li>
      </ul>
    </div>
  );

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <div className="text-center mb-6 py-3 bg-blue-600 text-white rounded-lg shadow-md">
        <h1 className="text-2xl font-bold">Monthly Testing Dashboard</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {renderSummaryCard(thisMonthDate, thisMonthStats)}
        {renderSummaryCard(lastMonthDate, lastMonthStats)}
        {renderSummaryCard(monthBeforeLastDate, monthBeforeLastStats)}
      </div>
    </div>
  );
};

export default Dashboard;