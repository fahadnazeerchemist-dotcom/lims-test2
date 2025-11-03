import React, { useState, useCallback, FormEvent, useEffect, useRef } from 'react';
import Modal from '../ui/Modal';
import { useFirebase, updateDocument } from '../../services/firebaseService';
import { ChemicalBatch } from '../../types';
import flatpickr from 'flatpickr';

interface EditChemicalModalProps {
  isOpen: boolean;
  onClose: () => void;
  chemicalBatch: ChemicalBatch;
}

const EditChemicalModal: React.FC<EditChemicalModalProps> = ({ isOpen, onClose, chemicalBatch }) => {
  const { db } = useFirebase();
  const [formData, setFormData] = useState<Partial<Omit<ChemicalBatch, 'fb_id'>>>(chemicalBatch);
  const [isLoading, setIsLoading] = useState(false);
  const expiryDatePickerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setFormData(chemicalBatch);
      // Initialize Flatpickr
      if (expiryDatePickerRef.current) {
        flatpickr(expiryDatePickerRef.current, {
          dateFormat: "Y-m-d", // YYYY-MM-DD
          defaultDate: chemicalBatch.expiryDate,
          onChange: (selectedDates, dateStr) => setFormData(prev => ({ ...prev, expiryDate: dateStr })),
        });
      }
    }
  }, [isOpen, chemicalBatch]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { id, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [id.replace('editChemical', '').replace('edit', '').toLowerCase()]: type === 'number' ? parseFloat(value) : value,
    }));
  }, []);

  const handleSubmit = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    if (!db) return;

    setIsLoading(true);
    try {
      await updateDocument('chemicalBatches', chemicalBatch.fb_id, formData);
      onClose();
    } catch (error) {
      console.error('Error updating chemical batch:', error);
      alert('Failed to update chemical batch. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [db, chemicalBatch.fb_id, formData, onClose]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Chemical Details" className="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="editChemicalId" className="block text-sm font-medium text-gray-700">Chemical ID (Read-only)</label>
          <input
            type="number"
            id="editChemicalId"
            className="mt-1 block w-full input-field bg-gray-100"
            value={formData.id || ''}
            readOnly
          />
        </div>
        <div>
          <label htmlFor="editChemicalName" className="block text-sm font-medium text-gray-700">Chemical Name</label>
          <input
            type="text"
            id="editChemicalName"
            className="mt-1 block w-full input-field"
            value={formData.name || ''}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label htmlFor="editBatchNumber" className="block text-sm font-medium text-gray-700">Batch Number</label>
          <input
            type="text"
            id="editBatchNumber"
            className="mt-1 block w-full input-field"
            value={formData.batchNumber || ''}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label htmlFor="editExpiryDate" className="block text-sm font-medium text-gray-700">Expiry Date</label>
          <input type="text" id="editExpiryDate" ref={expiryDatePickerRef} className="mt-1 block w-full input-field border-blue-400 bg-blue-50" required />
        </div>
        <div>
          <label htmlFor="editCasNumber" className="block text-sm font-medium text-gray-700">CAS Number</label>
          <input
            type="text"
            id="editCasNumber"
            className="mt-1 block w-full input-field"
            value={formData.cas || ''}
            onChange={handleChange}
          />
        </div>
        <div>
          <label htmlFor="editChemicalQuantity" className="block text-sm font-medium text-gray-700">Current Quantity (Editable)</label>
          <input
            type="number"
            id="editChemicalQuantity"
            className="mt-1 block w-full input-field"
            step="any"
            value={formData.quantity || ''}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label htmlFor="editReorderLevel" className="block text-sm font-medium text-gray-700">Low Stock Level</label>
          <input
            type="number"
            id="editReorderLevel"
            className="mt-1 block w-full input-field"
            min={0}
            step="any"
            value={formData.reorderLevel || ''}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label htmlFor="editLocation" className="block text-sm font-medium text-gray-700">Storage Location</label>
          <input
            type="text"
            id="editLocation"
            className="mt-1 block w-full input-field"
            value={formData.location || ''}
            onChange={handleChange}
          />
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
            {isLoading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default EditChemicalModal;