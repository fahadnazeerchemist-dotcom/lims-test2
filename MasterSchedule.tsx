import React from 'react';
import { StabilityStudy } from '../../types';
import { MASTER_SCHEDULE_INTERVALS } from '../../constants';

interface MasterScheduleProps {
  stabilityStudies: StabilityStudy[];
  onAddStudy: () => void;
  onDeleteStudy: (id: string) => void;
  printSingleView: (targetId: string) => void;
}

const MasterSchedule: React.FC<MasterScheduleProps> = ({ stabilityStudies, onAddStudy, onDeleteStudy, printSingleView }) => {
  return (
    <div id="stability-master-schedule-content" className="bg-white p-6 rounded-lg shadow-md">
      <div className="flex justify-between items-center mb-6 pt-4 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-gray-800 text-center flex-grow">Master Stability Study Schedule</h1>
        <div className="flex-grow text-right no-print">
          <button onClick={() => printSingleView('stability-master-schedule-content')} className="btn-primary bg-cyan-600 hover:bg-cyan-700 text-sm px-4 py-2.5">
            <i className="fas fa-print mr-2"></i> Print Schedule
          </button>
        </div>
      </div>

      <div className="mb-6 no-print">
        <button onClick={onAddStudy} className="btn-success flex items-center text-sm py-2.5 px-4">
          <i className="fas fa-plus mr-2"></i> Add New Stability Study
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg shadow-md border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-800">
            <tr>
              <th className="table-header text-left">Product</th>
              <th className="table-header text-left">Batch No.</th>
              <th className="table-header">Pack Size</th>
              <th className="table-header">MFG Date</th>
              <th className="table-header">Expiry Date</th>
              <th className="table-header">Start Date</th>
              <th className="table-header">Condition</th>
              {MASTER_SCHEDULE_INTERVALS.map(interval => (
                <th key={interval} className="table-header">{interval}</th>
              ))}
              <th className="table-header w-20 no-print">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {stabilityStudies.length === 0 ? (
              <tr>
                <td colSpan={7 + MASTER_SCHEDULE_INTERVALS.length} className="table-cell text-center py-4 text-gray-500">
                  No stability studies added yet.
                </td>
              </tr>
            ) : (
              stabilityStudies.map(study => (
                <tr key={study.id} className="hover:bg-gray-100">
                  <td className="table-cell text-left font-medium">{study.productName}</td>
                  <td className="table-cell text-left">{study.batchNumber}</td>
                  <td className="table-cell">{study.packSize}</td>
                  <td className="table-cell">{study.mfgDate}</td>
                  <td className="table-cell">{study.expDate}</td>
                  <td className="table-cell">{study.startDate}</td>
                  <td className="table-cell">{study.condition}</td>
                  {MASTER_SCHEDULE_INTERVALS.map(interval => (
                    <td key={interval} className="table-cell">{study.pullDates[interval] || '—'}</td>
                  ))}
                  <td className="table-cell no-print text-center">
                    <button onClick={() => onDeleteStudy(study.id)} className="btn-danger text-xs px-2 py-1.5">
                      <i className="fas fa-trash-alt"></i>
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

export default MasterSchedule;