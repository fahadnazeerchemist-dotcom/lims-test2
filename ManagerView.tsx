import React, { useState, useCallback } from 'react';
import { Sample } from '../../types';

interface ManagerViewProps {
  samples: Sample[];
  onRegisterSample: () => void;
  onSelectHistoryDate: (date: string) => void;
  uniqueHistoryDates: string[];
  currentFilterDate: string;
  toDDMMYYYY: (timestamp: Date | undefined) => string;
  managerSearchTerm: string;
  setManagerSearchTerm: (term: string) => void;
}

const ManagerView: React.FC<ManagerViewProps> = ({
  samples,
  onRegisterSample,
  onSelectHistoryDate,
  uniqueHistoryDates,
  currentFilterDate,
  toDDMMYYYY,
  managerSearchTerm,
  setManagerSearchTerm,
}) => {
  const [showAll, setShowAll] = useState(false);

  const displayDateText = currentFilterDate
    ? `History Report for ${toDDMMYYYY(new Date(currentFilterDate))}`
    : `Activity Log (All Active Samples)`;

  const handleViewAll = useCallback(() => {
    setShowAll(true);
    onSelectHistoryDate(''); // Clear date filter
  }, [onSelectHistoryDate]);

  const getStatusBadgeClass = useCallback((status: Sample['status']) => {
    switch (status) {
      case 'Pending':
        return 'bg-blue-500';
      case 'Testing in Progress':
        return 'bg-yellow-500 text-black';
      case 'Pending Review':
        return 'bg-orange-500';
      case 'Pass':
      case 'Approved':
        return 'bg-green-600';
      case 'Fail':
        return 'bg-red-600';
      case 'Resample':
        return 'bg-purple-600';
      default:
        return 'bg-gray-500';
    }
  }, []);

  const handlePrintReport = useCallback((sample: Sample) => {
    // This is a simplified print for an individual report.
    // In a real application, you might navigate to a print-friendly page
    // or generate a complex PDF.
    alert(`Preparing print report for Sample ID: ${sample.id} (${sample.productName} / ${sample.batchNumber}).`);
    // Example: Triggering a simple window print. Actual content for print would need to be rendered.
    // For this app, the 'Daily Summary' button handles the main print.
    window.print();
  }, []);

  return (
    <div className="workflow-view bg-white p-6 rounded-lg shadow-md">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6 no-print">
        <button onClick={onRegisterSample} className="btn-success flex-shrink-0 text-sm py-2.5 px-4">
          <i className="fas fa-plus-circle mr-2"></i> Register New Sample
        </button>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label htmlFor="history-select" className="text-gray-700 font-medium whitespace-nowrap">View Report for Date:</label>
          <select
            id="history-select"
            className="input-field w-full sm:w-48"
            value={currentFilterDate}
            onChange={(e) => { onSelectHistoryDate(e.target.value); setShowAll(false); }}
          >
            <option value="">-- All Active --</option>
            {uniqueHistoryDates.map((date) => (
              <option key={date} value={date}>{toDDMMYYYY(new Date(date))}</option>
            ))}
          </select>
        </div>
        <button onClick={handleViewAll} className="btn-secondary flex-shrink-0 text-sm py-2.5 px-4">
          View All
        </button>
      </div>

      <h4 className="text-lg font-semibold text-gray-800 mb-4">{displayDateText}</h4>
      <input
        type="text"
        placeholder="Search by Product, Batch, or QC #..."
        className="input-field mb-6 no-print"
        value={managerSearchTerm}
        onChange={(e) => setManagerSearchTerm(e.target.value)}
      />

      <div className="overflow-x-auto rounded-lg shadow-md border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-800">
            <tr>
              <th className="table-header">Date Received</th>
              <th className="table-header">Product Name</th>
              <th className="table-header">Batch #</th>
              <th className="table-header">Status</th>
              <th className="table-header no-print">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {samples.length === 0 ? (
              <tr>
                <td colSpan={5} className="table-cell text-center py-4 text-gray-500">
                  No active samples found.
                </td>
              </tr>
            ) : (
              samples.map((sample) => (
                <tr key={sample.id} className="hover:bg-gray-100">
                  <td className="table-cell">{toDDMMYYYY(sample.registrationDate as Date)}</td>
                  <td className="table-cell font-medium">{sample.productName}</td>
                  <td className="table-cell">{sample.batchNumber}</td>
                  <td className="table-cell">
                    <span className={`px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(sample.status)} text-white`}>
                      {sample.status}
                    </span>
                  </td>
                  <td className="table-cell no-print">
                    <button
                      onClick={() => handlePrintReport(sample)}
                      className="btn-secondary text-sm px-3 py-1 bg-cyan-100 text-cyan-700 hover:bg-cyan-200"
                      title="Print Report"
                    >
                      <i className="fas fa-print"></i>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ManagerView;