import React, { useState, useCallback, FormEvent, useEffect, useRef } from 'react';
import Modal from '../ui/Modal';
import { StabilityStudy } from '../../types';
import flatpickr from 'flatpickr';
import { format } from 'date-fns';

interface TestResultsModalProps {
  isOpen: boolean;
  onClose: () => void;
  study: StabilityStudy;
  interval: string; // e.g., '3M', '6M'
  onSave: (studyId: string, interval: string, results: { name: string; result: string; }[], completionDate: string) => void;
}

const TestResultsModal: React.FC<TestResultsModalProps> = ({ isOpen, onClose, study, interval, onSave }) => {
  const [testResults, setTestResults] = useState<{ name: string; result: string; }[]>([]);
  const [completionDate, setCompletionDate] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const testDateRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && study) {
      const existingResults = study.results?.[interval];
      const initialResults: { name: string; result: string; }[] = [];
      const initialCompletionDate = existingResults?.completionDate || format(new Date(), 'dd/MM/yyyy');

      study.testProfile.forEach(group => {
        group.subTests.forEach(sub => {
          const found = existingResults?.values?.find(r => r.name === sub.name);
          initialResults.push({ name: sub.name, result: found?.result || '' });
        });
      });

      setTestResults(initialResults);
      setCompletionDate(initialCompletionDate);

      if (testDateRef.current) {
        flatpickr(testDateRef.current, {
          dateFormat: "d/m/Y",
          defaultDate: initialCompletionDate,
          onChange: (selectedDates, dateStr) => setCompletionDate(dateStr),
        });
      }
    }
  }, [isOpen, study, interval]);

  const handleResultChange = useCallback((index: number, value: string) => {
    setTestResults(prev => {
      const newResults = [...prev];
      newResults[index] = { ...newResults[index], result: value };
      return newResults;
    });
  }, []);

  const handleSubmit = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      // Basic validation
      if (!completionDate || testResults.some(r => !r.result.trim())) {
        alert('Please fill in the test completion date and all test results.');
        return;
      }
      await onSave(study.id, interval, testResults, completionDate);
    } catch (error) {
      console.error('Error saving test results:', error);
      alert('Failed to save test results. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [study.id, interval, testResults, completionDate, onSave]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Enter Test Results for ${study.productName} (Batch: ${study.batchNumber}) - Interval: ${interval}`} className="max-w-3xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="mb-6">
          <label htmlFor="s-testDate-results" className="block text-sm font-medium text-gray-700">Test Completion Date</label>
          <input type="text" id="s-testDate-results" ref={testDateRef} className="mt-1 block w-fit input-field border-blue-400 bg-blue-50" required />
        </div>

        <div className="overflow-x-auto rounded-lg shadow-md border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-800">
              <tr>
                <th className="table-header text-left">Test Group</th>
                <th className="table-header text-left">Test Parameter</th>
                <th className="table-header text-left">Acceptance Limit</th>
                <th className="table-header text-left">Result</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {study.testProfile.flatMap((group, groupIndex) =>
                group.subTests.map((sub, subIndex) => {
                  const resultIndex = study.testProfile.slice(0, groupIndex).flatMap(g => g.subTests).length + subIndex;
                  return (
                    <tr key={`${group.name}-${sub.name}`} className="hover:bg-gray-100">
                      {subIndex === 0 && (
                        <td rowSpan={group.subTests.length} className="table-cell align-top text-left font-semibold">
                          {group.name}
                        </td>
                      )}
                      <td className="table-cell text-left">{sub.name}</td>
                      <td className="table-cell text-left">{sub.limits}</td>
                      <td className="table-cell text-left">
                        <input
                          type="text"
                          className="w-full input-field text-sm p-1"
                          value={testResults[resultIndex]?.result || ''}
                          onChange={(e) => handleResultChange(resultIndex, e.target.value)}
                          required
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            disabled={isLoading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-primary"
            disabled={isLoading}
          >
            {isLoading ? 'Saving...' : <><i className="fas fa-save mr-2"></i> Save Results</>}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default TestResultsModal;