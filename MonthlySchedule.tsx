import React, { useCallback, useMemo } from 'react';
import { StabilityStudy } from '../../types';
import { format } from 'date-fns';

interface MonthlyScheduleProps {
  monthlyPulls: { study: StabilityStudy; interval: string; dateStr: string }[];
  currentDate: Date;
  // Fix: Changed setCurrentDate prop type to allow functional updates
  setCurrentDate: React.Dispatch<React.SetStateAction<Date>>; 
  onUpdatePullStatus: (studyId: string, interval: string, status: 'Pending' | 'In-Progress' | 'Completed') => void;
  onPerformTest: (study: StabilityStudy, interval: string) => void;
  printSingleView: (targetId: string) => void;
}

const MonthlySchedule: React.FC<MonthlyScheduleProps> = ({
  monthlyPulls,
  currentDate,
  setCurrentDate,
  onUpdatePullStatus,
  onPerformTest,
  printSingleView,
}) => {
  const currentMonthYearString = format(currentDate, 'MMMM yyyy');

  const handlePrevMonth = useCallback(() => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(newDate.getMonth() - 1);
      return newDate;
    });
  }, [setCurrentDate]);

  const handleNextMonth = useCallback(() => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(newDate.getMonth() + 1);
      return newDate;
    });
  }, [setCurrentDate]);

  const getStatusBadgeClass = useCallback((status: string) => {
    switch (status) {
      case 'Pending':
        return 'bg-blue-500';
      case 'In-Progress':
        return 'bg-yellow-500 text-black';
      case 'Completed':
        return 'bg-green-600';
      default:
        return 'bg-gray-500';
    }
  }, []);

  return (
    <div id="stability-monthly-schedule-content" className="bg-white p-6 rounded-lg shadow-md">
      <div className="flex justify-between items-center mb-6 pt-4 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-gray-800 text-center flex-grow">Monthly Stability Schedule</h1>
        <div className="flex-grow text-right no-print">
          <button onClick={() => printSingleView('stability-monthly-schedule-content')} className="btn-primary bg-cyan-600 hover:bg-cyan-700 text-sm px-4 py-2.5">
            <i className="fas fa-print mr-2"></i> Print Schedule
          </button>
        </div>
      </div>

      <h2 className="print-only-header text-2xl font-bold text-gray-800 mb-4">{currentMonthYearString}</h2>

      <div className="flex justify-center items-center gap-4 mb-6 no-print">
        <button onClick={handlePrevMonth} className="btn-secondary text-sm px-4 py-2.5">
          <i className="fas fa-chevron-left mr-2"></i> Previous
        </button>
        <h3 className="text-xl font-bold text-gray-800 min-w-[150px] text-center">{currentMonthYearString}</h3>
        <button onClick={handleNextMonth} className="btn-secondary text-sm px-4 py-2.5">
          Next <i className="fas fa-chevron-right ml-2"></i>
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg shadow-md border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-800">
            <tr>
              <th className="table-header">Pull Date</th>
              <th className="table-header text-left">Product</th>
              <th className="table-header text-left">Batch No.</th>
              <th className="table-header">Interval</th>
              <th className="table-header">Condition</th>
              <th className="table-header">Status</th>
              <th className="table-header w-28 no-print">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {monthlyPulls.length === 0 ? (
              <tr>
                <td colSpan={7} className="table-cell text-center py-4 text-gray-500">
                  No scheduled pulls for {currentMonthYearString}.
                </td>
              </tr>
            ) : (
              monthlyPulls.map(({ study, interval, dateStr }) => {
                const status = study.pulls[interval]?.status || 'Pending';
                return (
                  <tr key={`${study.id}-${interval}`} className="hover:bg-gray-100">
                    <td className="table-cell">{dateStr}</td>
                    <td className="table-cell text-left font-medium">{study.productName}</td>
                    <td className="table-cell text-left">{study.batchNumber}</td>
                    <td className="table-cell">{interval}</td>
                    <td className="table-cell">{study.condition}</td>
                    <td className="table-cell">
                      <select
                        className={`input-field text-sm px-2.5 py-1.5 rounded-md ${getStatusBadgeClass(status)} text-white`}
                        value={status}
                        onChange={(e) => onUpdatePullStatus(study.id, interval, e.target.value as 'Pending' | 'In-Progress' | 'Completed')}
                      >
                        <option value="Pending" className="bg-blue-500 text-white">Pending</option>
                        <option value="In-Progress" className="bg-yellow-500 text-black">In-Progress</option>
                        <option value="Completed" className="bg-green-600 text-white">Completed</option>
                      </select>
                    </td>
                    <td className="table-cell no-print text-center">
                      <button
                        onClick={() => onPerformTest(study, interval)}
                        className="btn-primary text-sm px-2 py-1.5 flex items-center justify-center gap-1 bg-purple-600 hover:bg-purple-700"
                      >
                        <i className="fas fa-vial"></i> Test
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default MonthlySchedule;