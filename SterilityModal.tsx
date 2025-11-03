import React, { useState, useCallback, FormEvent, useEffect, useRef } from 'react';
import Modal from '../ui/Modal';
import { SterilityEntry } from '../../types';
import flatpickr from 'flatpickr';

interface SterilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (entryData: Omit<SterilityEntry, 'id'>) => Promise<void>;
  initialData: SterilityEntry | null;
}

const SterilityModal: React.FC<SterilityModalProps> = ({ isOpen, onClose, onSave, initialData }) => {
  const [formData, setFormData] = useState<Omit<SterilityEntry, 'id'>>(initialData || {
    date: '',
    productName: '',
    batchNumber: '',
    activity: 'Sterility Test',
    endDate: '',
    releaseDate: '',
    sterilityStatus: 'In-Progress',
    betStatus: 'In-Progress',
    remarks: '',
  });
  const [isLoading, setIsLoading] = useState(false);

  const datePickerRef = useRef<HTMLInputElement>(null);
  const endDatePickerRef = useRef<HTMLInputElement>(null);
  const releaseDatePickerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      const today = new Date();
      const formattedToday = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;

      setFormData(initialData || {
        date: formattedToday,
        productName: '',
        batchNumber: '',
        activity: 'Sterility Test',
        endDate: '',
        releaseDate: '',
        sterilityStatus: 'In-Progress',
        betStatus: 'In-Progress',
        remarks: '',
      });

      // Initialize Flatpickr instances
      if (datePickerRef.current) {
        flatpickr(datePickerRef.current, {
          dateFormat: "d/m/Y",
          defaultDate: initialData?.date || "today",
          onChange: (selectedDates, dateStr) => setFormData(prev => ({ ...prev, date: dateStr })),
        });
      }
      if (endDatePickerRef.current) {
        flatpickr(endDatePickerRef.current, {
          dateFormat: "d/m/Y",
          defaultDate: initialData?.endDate || null,
          onChange: (selectedDates, dateStr) => setFormData(prev => ({ ...prev, endDate: dateStr })),
        });
      }
      if (releaseDatePickerRef.current) {
        flatpickr(releaseDatePickerRef.current, {
          dateFormat: "d/m/Y",
          defaultDate: initialData?.releaseDate || null,
          onChange: (selectedDates, dateStr) => setFormData(prev => ({ ...prev, releaseDate: dateStr })),
        });
      }
    }
  }, [isOpen, initialData]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleSubmit = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    await onSave(formData);
    setIsLoading(false);
  }, [formData, onSave]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? 'Edit Sterility Test' : 'Add New Sterility Test'} className="max-w-2xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="s-date" className="block text-sm font-medium text-gray-700">Date</label>
            <input type="text" id="s-date" name="date" ref={datePickerRef} className="mt-1 block w-full input-field border-blue-400 bg-blue-50" required />
          </div>
          <div>
            <label htmlFor="s-productName-sterility" className="block text-sm font-medium text-gray-700">Product Name</label>
            <input
              type="text"
              id="s-productName-sterility"
              name="productName"
              className="mt-1 block w-full input-field"
              value={formData.productName}
              onChange={handleChange}
              required
            />
          </div>
          <div>
            <label htmlFor="s-batchNumber-sterility" className="block text-sm font-medium text-gray-700">Batch No.</label>
            <input
              type="text"
              id="s-batchNumber-sterility"
              name="batchNumber"
              className="mt-1 block w-full input-field"
              value={formData.batchNumber}
              onChange={handleChange}
              required
            />
          </div>
          <div>
            <label htmlFor="s-activity-sterility" className="block text-sm font-medium text-gray-700">Activity</label>
            <input
              type="text"
              id="s-activity-sterility"
              name="activity"
              className="mt-1 block w-full input-field"
              value={formData.activity}
              onChange={handleChange}
            />
          </div>
          <div>
            <label htmlFor="s-endDate" className="block text-sm font-medium text-gray-700">End Date</label>
            <input type="text" id="s-endDate" name="endDate" ref={endDatePickerRef} className="mt-1 block w-full input-field border-blue-400 bg-blue-50" />
          </div>
          <div>
            <label htmlFor="s-releaseDate" className="block text-sm font-medium text-gray-700">Release Date</label>
            <input type="text" id="s-releaseDate" name="releaseDate" ref={releaseDatePickerRef} className="mt-1 block w-full input-field border-blue-400 bg-blue-50" />
          </div>
          <div>
            <label htmlFor="s-sterilityStatus" className="block text-sm font-medium text-gray-700">Sterility Status</label>
            <select
              id="s-sterilityStatus"
              name="sterilityStatus"
              className="mt-1 block w-full input-field"
              value={formData.sterilityStatus}
              onChange={handleChange}
            >
              <option>Pass</option>
              <option>Fail</option>
              <option>In-Progress</option>
            </select>
          </div>
          <div>
            <label htmlFor="s-betStatus" className="block text-sm font-medium text-gray-700">BET Status</label>
            <select
              id="s-betStatus"
              name="betStatus"
              className="mt-1 block w-full input-field"
              value={formData.betStatus}
              onChange={handleChange}
            >
              <option>Pass</option>
              <option>Fail</option>
              <option>In-Progress</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="s-remarks-sterility" className="block text-sm font-medium text-gray-700">Remarks</label>
            <input
              type="text"
              id="s-remarks-sterility"
              name="remarks"
              className="mt-1 block w-full input-field"
              value={formData.remarks}
              onChange={handleChange}
            />
          </div>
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
            {isLoading ? 'Saving...' : <><i className="fas fa-save mr-2"></i> Save</>}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default SterilityModal;