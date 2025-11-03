import React, { useCallback } from 'react';
import { Sample } from '../../types';
import { useFirebase } from '../../services/firebaseService';

interface AnalystWorkbenchProps {
  samples: Sample[];
  onUpdateSample: (sample: Sample) => void;
  analystSearchTerm: string;
  setAnalystSearchTerm: (term: string) => void;
}

const AnalystWorkbench: React.FC<AnalystWorkbenchProps> = ({
  samples,
  onUpdateSample,
  analystSearchTerm,
  setAnalystSearchTerm,
}) => {
  const { toDDMMYYYY } = useFirebase();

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

  return (
    <div className="workflow-view bg-white p-6 rounded-lg shadow-md">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Analyst Workbench</h2>
        <input
          type="text"
          id="analyst-search"
          placeholder="Search by Product Name or Batch #..."
          className="input-field w-full sm:w-auto max-w-sm"
          value={analystSearchTerm}
          onChange={(e) => setAnalystSearchTerm(e.target.value)}
        />
      </div>

      <h4 className="text-lg font-semibold text-gray-800 mb-4">Assigned and Pending Samples</h4>
      <div className="overflow-x-auto rounded-lg shadow-md border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-800">
            <tr>
              <th className="table-header">Date Received</th>
              <th className="table-header">Product Name</th>
              <th className="table-header">Batch #</th>
              <th className="table-header">Status</th>
              <th className="table-header no-print">Action</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {samples.length === 0 ? (
              <tr>
                <td colSpan={5} className="table-cell text-center py-4 text-gray-500">
                  No samples assigned for testing.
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
                    {(sample.status === 'Testing in Progress' || sample.status === 'Pending') && (
                      <button
                        onClick={() => onUpdateSample(sample)}
                        className="btn-warning text-sm px-3 py-1.5 flex items-center justify-center gap-1"
                        title={sample.status === 'Pending' ? 'Start Testing' : 'Enter/Edit Results'}
                      >
                        <i className={sample.status === 'Pending' ? 'fas fa-play' : 'fas fa-edit'}></i>
                        {sample.status === 'Pending' ? ' Start' : ' Edit'}
                      </button>
                    )}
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

export default AnalystWorkbench;