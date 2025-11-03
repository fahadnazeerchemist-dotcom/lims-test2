import React, { useState, useCallback, FormEvent, useEffect, useRef } from 'react';
import Modal from '../ui/Modal';
import { StabilityStudy, TestProfileGroup, TestProfileSubTest } from '../../types';
import { DEFAULT_TEST_PROFILES } from '../../constants';
import flatpickr from 'flatpickr';
import { format } from 'date-fns';

interface StabilityStudyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (studyData: Omit<StabilityStudy, 'id'>) => void;
  initialData: StabilityStudy | null; // For editing
}

const StabilityStudyModal: React.FC<StabilityStudyModalProps> = ({ isOpen, onClose, onSave, initialData }) => {
  const [formData, setFormData] = useState<Omit<StabilityStudy, 'id' | 'pullDates' | 'pulls' | 'results'>>(initialData || {
    productName: '',
    productType: undefined, // Changed from '' to undefined
    batchNumber: '',
    packSize: '',
    mfgDate: '',
    expDate: '',
    startDate: '',
    initialResultsDate: '',
    condition: undefined, // Changed from '' to undefined
    testProfile: [],
  });
  const [isATChecked, setIsATChecked] = useState(false);
  const [isLTChecked, setIsLTChecked] = useState(false);
  const [selectedATIntervals, setSelectedATIntervals] = useState<string[]>([]);
  const [selectedLTIntervals, setSelectedLTIntervals] = useState<string[]>([]);
  const [customTestGroups, setCustomTestGroups] = useState<TestProfileGroup[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Refs for Flatpickr inputs
  const mfgDateRef = useRef<HTMLInputElement>(null);
  const expDateRef = useRef<HTMLInputElement>(null);
  const startDateRef = useRef<HTMLInputElement>(null);
  const initialDateRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setFormData(initialData);
        // Safely check condition for includes, as it might be undefined
        setIsATChecked(initialData.condition?.includes('AT') || false);
        setIsLTChecked(initialData.condition?.includes('LT') || false);
        // Populate selected intervals for editing (more complex logic for combined conditions)
        // For simplicity, we assume one condition per study instance.
        if (initialData.condition?.includes('AT')) setSelectedATIntervals(Object.keys(initialData.pullDates));
        if (initialData.condition?.includes('LT')) setSelectedLTIntervals(Object.keys(initialData.pullDates));
        setCustomTestGroups(initialData.testProfile);
      } else {
        const today = format(new Date(), 'dd/MM/yyyy');
        setFormData({
          productName: '', productType: undefined, batchNumber: '', packSize: '', mfgDate: '', expDate: '', startDate: today, initialResultsDate: today, condition: undefined, testProfile: [],
        });
        setIsATChecked(false);
        setIsLTChecked(false);
        setSelectedATIntervals(['3M', '6M']); // Default selections
        setSelectedLTIntervals(['3M', '6M', '9M', '12M', '18M', '24M']); // Default selections
        setCustomTestGroups([]);
      }

      // Initialize flatpickr instances
      const initFlatpickr = (ref: React.RefObject<HTMLInputElement>, defaultDate: string | Date | null, onChange: (dateStr: string) => void) => {
        if (ref.current) {
          flatpickr(ref.current, {
            dateFormat: "d/m/Y",
            defaultDate: defaultDate,
            onChange: (selectedDates, dateStr) => onChange(dateStr),
          });
        }
      };

      initFlatpickr(mfgDateRef, initialData?.mfgDate || null, (dateStr) => setFormData(prev => ({ ...prev, mfgDate: dateStr })));
      initFlatpickr(expDateRef, initialData?.expDate || null, (dateStr) => setFormData(prev => ({ ...prev, expDate: dateStr })));
      initFlatpickr(startDateRef, initialData?.startDate || "today", (dateStr) => setFormData(prev => ({ ...prev, startDate: dateStr })));
      initFlatpickr(initialDateRef, initialData?.initialResultsDate || "today", (dateStr) => setFormData(prev => ({ ...prev, initialResultsDate: dateStr })));

    }
  }, [isOpen, initialData]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }, []);

  const handleATIntervalChange = useCallback((interval: string, checked: boolean) => {
    setSelectedATIntervals(prev =>
      checked ? [...prev, interval] : prev.filter(i => i !== interval)
    );
  }, []);

  const handleLTIntervalChange = useCallback((interval: string, checked: boolean) => {
    setSelectedLTIntervals(prev =>
      checked ? [...prev, interval] : prev.filter(i => i !== interval)
    );
  }, []);

  const renderInitialTestProfileForm = useCallback((productType: string) => {
    const tests = DEFAULT_TEST_PROFILES[productType as keyof typeof DEFAULT_TEST_PROFILES];
    setCustomTestGroups(tests ? JSON.parse(JSON.stringify(tests)) : []); // Deep copy to avoid mutating default
  }, []);

  const addCustomTestRow = useCallback((groupName = '', paramName = '', limits = '', initialResult = '') => {
    setCustomTestGroups(prevGroups => {
      const lastGroupIndex = prevGroups.length > 0 ? prevGroups.length - 1 : 0;
      const lastGroupName = prevGroups[lastGroupIndex]?.name || '';

      const newGroup: TestProfileGroup = {
        name: groupName || (lastGroupName || `Custom Test ${prevGroups.length + 1}`),
        subTests: [{ name: paramName, limits: limits, result: initialResult }],
      };

      if (!groupName && !paramName && !limits && !initialResult) {
        // If adding a blank new row, always create a new group
        return [...prevGroups, newGroup];
      }

      // Otherwise, try to add to an existing group, or create a new one
      const existingGroup = prevGroups.find(g => g.name === groupName);
      if (existingGroup) {
        return prevGroups.map(g =>
          g.name === groupName
            ? { ...g, subTests: [...g.subTests, { name: paramName, limits: limits, result: initialResult }] }
            : g
        );
      } else {
        return [...prevGroups, newGroup];
      }
    });
  }, []);


  const handleTestGroupChange = useCallback((groupIndex: number, newGroupName: string) => {
    setCustomTestGroups(prevGroups => {
      const newGroups = [...prevGroups];
      newGroups[groupIndex].name = newGroupName;
      return newGroups;
    });
  }, []);

  const handleSubTestChange = useCallback((groupIndex: number, subIndex: number, field: keyof TestProfileSubTest, value: string) => {
    setCustomTestGroups(prevGroups => {
      const newGroups = [...prevGroups];
      const newSubTests = [...newGroups[groupIndex].subTests];
      newSubTests[subIndex] = { ...newSubTests[subIndex], [field]: value };
      newGroups[groupIndex].subTests = newSubTests;
      return newGroups;
    });
  }, []);

  const removeTestGroup = useCallback((groupIndex: number) => {
    setCustomTestGroups(prevGroups => prevGroups.filter((_, i) => i !== groupIndex));
  }, []);

  const calculatePullDates = useCallback((startDateStr: string, selectedIntervals: string[]) => {
    const [day, month, year] = startDateStr.split('/').map(Number);
    const startDate = new Date(year, month - 1, day);
    if (isNaN(startDate.getTime())) return {};

    const allIntervals: { [key: string]: number } = { '1M': 1, '2M': 2, '3M': 3, '4M': 4, '5M': 5, '6M': 6, '9M': 9, '12M': 12, '18M': 18, '24M': 24, '36M': 36 };
    let dates: { [key: string]: string } = {};

    for (const intervalKey of selectedIntervals) {
      const monthOffset = allIntervals[intervalKey];
      if (monthOffset === undefined) continue;

      const pullDate = new Date(startDate.getTime());
      const originalMonth = pullDate.getMonth();

      pullDate.setMonth(originalMonth + monthOffset);

      // Adjust day if new month has fewer days than original month
      if (pullDate.getMonth() !== (originalMonth + monthOffset) % 12) {
        pullDate.setDate(0); // Set to last day of previous month
      }

      dates[intervalKey] = format(pullDate, 'dd/MM/yyyy');
    }
    return dates;
  }, []);

  const handleSubmit = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (!isATChecked && !isLTChecked) {
        throw new Error('Please select at least one storage condition.');
      }
      if (!formData.productType) {
        throw new Error('Please select a product type.');
      }
      if (!formData.startDate) {
        throw new Error('Please enter a study start date.');
      }
      if (!formData.initialResultsDate) {
        throw new Error('Please enter an initial test date.');
      }

      const initialResultsValues = customTestGroups.flatMap(group =>
        group.subTests.map(sub => {
          if (!group.name || !sub.name || !sub.limits || !sub.result) {
            throw new Error("All test protocol fields and initial results must be filled out.");
          }
          return { name: sub.name, result: sub.result };
        })
      );

      if (initialResultsValues.length === 0) {
        throw new Error('Please define at least one test for the study protocol and enter initial results.');
      }

      const baseStudyInfo: Omit<StabilityStudy, 'id' | 'condition' | 'pullDates' | 'pulls' | 'results'> = {
        productName: formData.productName,
        productType: formData.productType,
        batchNumber: formData.batchNumber,
        packSize: formData.packSize,
        mfgDate: formData.mfgDate,
        expDate: formData.expDate,
        startDate: formData.startDate,
        initialResultsDate: formData.initialResultsDate,
        testProfile: customTestGroups.map(group => ({
          name: group.name,
          subTests: group.subTests.map(sub => ({ name: sub.name, limits: sub.limits })),
        })),
      };

      if (isATChecked) {
        if (selectedATIntervals.length === 0) { throw new Error('Please select at least one interval for the Accelerated study.'); }
        onSave({
          ...baseStudyInfo,
          condition: "AT 40°C/75% RH",
          pullDates: calculatePullDates(formData.startDate, selectedATIntervals),
          pulls: {},
          results: {
            '0M': { values: initialResultsValues, completionDate: formData.initialResultsDate }
          }
        });
      }
      if (isLTChecked) {
        if (selectedLTIntervals.length === 0) { throw new Error('Please select at least one interval for the Long-Term study.'); }
        onSave({
          ...baseStudyInfo,
          condition: "LT 30°C/65% RH",
          pullDates: calculatePullDates(formData.startDate, selectedLTIntervals),
          pulls: {},
          results: {
            '0M': { values: initialResultsValues, completionDate: formData.initialResultsDate }
          }
        });
      }
      onClose();
    } catch (error: any) {
      alert(error.message);
    } finally {
      setIsLoading(false);
    }
  }, [formData, isATChecked, isLTChecked, selectedATIntervals, selectedLTIntervals, customTestGroups, calculatePullDates, onSave, onClose]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? 'Edit Stability Study' : 'Add New Stability Study'} className="max-w-4xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="flex flex-col">
            <label htmlFor="s-productName-stability" className="block text-sm font-medium text-gray-700">Product Name</label>
            <input type="text" id="s-productName-stability" name="productName" className="mt-1 block w-full input-field" value={formData.productName} onChange={handleChange} required />
          </div>
          <div className="flex flex-col">
            <label htmlFor="s-productType" className="block text-sm font-medium text-gray-700">Product Type</label>
            <select
              id="s-productType"
              name="productType"
              className="mt-1 block w-full input-field"
              value={formData.productType || ''} // Handle undefined for initial render
              onChange={(e) => {
                handleChange(e);
                renderInitialTestProfileForm(e.target.value);
              }}
              required
            >
              <option value="">-- Select Type --</option>
              {Object.keys(DEFAULT_TEST_PROFILES).map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col">
            <label htmlFor="s-batchNumber-stability" className="block text-sm font-medium text-gray-700">Batch No.</label>
            <input type="text" id="s-batchNumber-stability" name="batchNumber" className="mt-1 block w-full input-field" value={formData.batchNumber} onChange={handleChange} required />
          </div>
          <div className="flex flex-col">
            <label htmlFor="s-packSize" className="block text-sm font-medium text-gray-700">Pack Size</label>
            <input type="text" id="s-packSize" name="packSize" className="mt-1 block w-full input-field" value={formData.packSize} onChange={handleChange} required />
          </div>
          <div className="flex flex-col">
            <label htmlFor="s-mfgDate" className="block text-sm font-medium text-gray-700">MFG Date</label>
            <input type="text" id="s-mfgDate" name="mfgDate" ref={mfgDateRef} className="mt-1 block w-full input-field border-blue-400 bg-blue-50" required />
          </div>
          <div className="flex flex-col">
            <label htmlFor="s-expDate" className="block text-sm font-medium text-gray-700">Expiry Date</label>
            <input type="text" id="s-expDate" name="expDate" ref={expDateRef} className="mt-1 block w-full input-field border-blue-400 bg-blue-50" required />
          </div>
          <div className="flex flex-col col-span-full sm:col-span-2">
            <label htmlFor="s-startDate-stability" className="block text-sm font-medium text-gray-700">Study Start Date (for pull schedule)</label>
            <input type="text" id="s-startDate-stability" name="startDate" ref={startDateRef} className="mt-1 block w-full input-field border-blue-400 bg-blue-50" required />
          </div>

          <div className="flex flex-col col-span-full">
            <label className="block text-sm font-medium text-gray-700 mb-2">Storage Condition(s)</label>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <div className="flex items-center">
                <input type="checkbox" id="s-condition-at" className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" checked={isATChecked} onChange={(e) => setIsATChecked(e.target.checked)} value="AT 40°C/75% RH" />
                <label htmlFor="s-condition-at" className="ml-2 block text-sm text-gray-900">AT 40°C/75% RH</label>
              </div>
              <div className="flex items-center">
                <input type="checkbox" id="s-condition-lt" className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" checked={isLTChecked} onChange={(e) => setIsLTChecked(e.target.checked)} value="LT 30°C/65% RH" />
                <label htmlFor="s-condition-lt" className="ml-2 block text-sm text-gray-900">LT 30°C/65% RH</label>
              </div>
            </div>
          </div>

          {isATChecked && (
            <div id="at-intervals-container" className="flex flex-col col-span-full mt-4 p-4 border border-gray-200 rounded-lg bg-blue-50 shadow-inner">
              <label className="block text-sm font-medium text-gray-700 mb-3">Accelerated Intervals</label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
                {['1M', '2M', '3M', '4M', '5M', '6M'].map(interval => (
                  <div key={interval} className="flex items-center">
                    <input type="checkbox" id={`at-${interval}`} className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" checked={selectedATIntervals.includes(interval)} onChange={(e) => handleATIntervalChange(interval, e.target.checked)} value={interval} />
                    <label htmlFor={`at-${interval}`} className="ml-2 block text-sm text-gray-900">{interval}</label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isLTChecked && (
            <div id="lt-intervals-container" className="flex flex-col col-span-full mt-4 p-4 border border-gray-200 rounded-lg bg-blue-50 shadow-inner">
              <label className="block text-sm font-medium text-gray-700 mb-3">Long-Term Intervals</label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
                {['3M', '6M', '9M', '12M', '18M', '24M', '36M'].map(interval => (
                  <div key={interval} className="flex items-center">
                    <input type="checkbox" id={`lt-${interval}`} className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" checked={selectedLTIntervals.includes(interval)} onChange={(e) => handleLTIntervalChange(interval, e.target.checked)} value={interval} />
                    <label htmlFor={`lt-${interval}`} className="ml-2 block text-sm text-gray-900">{interval}</label>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {customTestGroups.length > 0 && (formData.productType) && (
          <div id="initial-results-container" className="flex flex-col col-span-full mt-8 pt-6 border-t border-gray-200 bg-white p-6 rounded-lg shadow-inner">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Define Test Protocol & Initial (0M) Results</h3>
            <div className="flex flex-col mb-4">
              <label htmlFor="s-initialDate" className="block text-sm font-medium text-gray-700">Initial Test Date</label>
              <input type="text" id="s-initialDate" name="initialResultsDate" ref={initialDateRef} className="mt-1 block w-fit input-field border-blue-400 bg-blue-50" required />
            </div>

            <div className="overflow-x-auto rounded-lg shadow-md border border-gray-200 mb-4">
              <table id="initial-results-table" className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-800">
                  <tr>
                    <th className="table-header text-left">Test Group</th>
                    <th className="table-header text-left">Test Parameter</th>
                    <th className="table-header text-left">Acceptance Limit</th>
                    <th className="table-header text-left">Initial (0M) Result</th>
                    <th className="table-header w-20 no-print">Action</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {customTestGroups.map((group, groupIndex) => (
                    group.subTests.map((sub, subIndex) => (
                      <tr key={`${groupIndex}-${subIndex}`} className="hover:bg-gray-100">
                        {subIndex === 0 && (
                          <td rowSpan={group.subTests.length} className="table-cell align-top text-left font-semibold">
                            <input
                              type="text"
                              className="w-full input-field text-sm p-1"
                              value={group.name}
                              onChange={(e) => handleTestGroupChange(groupIndex, e.target.value)}
                              placeholder="e.g., Assay"
                              required
                            />
                          </td>
                        )}
                        <td className="table-cell text-left">
                          <input
                            type="text"
                            className="w-full input-field text-sm p-1"
                            value={sub.name}
                            onChange={(e) => handleSubTestChange(groupIndex, subIndex, 'name', e.target.value)}
                            placeholder="e.g., (%)"
                            required
                          />
                        </td>
                        <td className="table-cell text-left">
                          <input
                            type="text"
                            className="w-full input-field text-sm p-1"
                            value={sub.limits}
                            onChange={(e) => handleSubTestChange(groupIndex, subIndex, 'limits', e.target.value)}
                            placeholder="e.g., 95.0 - 105.0"
                            required
                          />
                        </td>
                        <td className="table-cell text-left">
                          <input
                            type="text"
                            className="w-full input-field text-sm p-1"
                            value={sub.result || ''}
                            onChange={(e) => handleSubTestChange(groupIndex, subIndex, 'result', e.target.value)}
                            required
                          />
                        </td>
                        {subIndex === 0 && (
                          <td rowSpan={group.subTests.length} className="table-cell align-middle text-center no-print">
                            <button
                              type="button"
                              onClick={() => removeTestGroup(groupIndex)}
                              className="btn-danger text-xs px-2 py-1.5"
                            >
                              <i className="fas fa-trash-alt"></i>
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  ))}
                  {customTestGroups.length === 0 && (
                    <tr>
                      <td colSpan={5} className="table-cell text-center py-3 text-gray-500">
                        No tests defined. Add a custom test below.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <button
              type="button"
              onClick={() => addCustomTestRow('', '', '', '')}
              className="btn-secondary text-sm px-4 py-2.5 self-start flex items-center"
            >
              <i className="fas fa-plus mr-2"></i> Add Custom Test
            </button>
          </div>
        )}

        <div className="flex justify-end gap-3 mt-8 pt-4 border-t border-gray-200">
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
            {isLoading ? 'Saving...' : <><i className="fas fa-save mr-2"></i> Save Study</>}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default StabilityStudyModal;