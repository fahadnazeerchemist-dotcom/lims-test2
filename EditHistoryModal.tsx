import React, { useState, useCallback, FormEvent, useEffect } from 'react';
import Modal from '../ui/Modal';
import { useFirebase, updateDocument } from '../../services/firebaseService';
import { ChemicalTransaction } from '../../types';

interface EditHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: ChemicalTransaction;
}

const EditHistoryModal: React.FC<EditHistoryModalProps> = ({ isOpen, onClose, transaction }) => {
  const { db } = useFirebase();
  const [formData, setFormData] = useState<Partial<ChemicalTransaction>>(transaction);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFormData(transaction);
    }
  }, [isOpen, transaction]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { id, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [id.replace('editHistory', '').toLowerCase()]: type === 'number' ? parseFloat(value) : value,
    }));
  }, []);

  const handleSubmit = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    if (!db) return;

    setIsLoading(true);
    try {
      await updateDocument('chemicalTransactions', transaction.id, formData);
      onClose();
    } catch (error) {
      console.error('Error updating usage history:', error);
      alert('Failed to update usage history. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [db, transaction.id, formData, onClose]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Usage History Entry" className="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="editHistoryChemical" className="block text-sm font-medium text-gray-700">Chemical (Read-only)</label>
          <input
            type="text"
            id="editHistoryChemical"
            className="mt-1 block w-full input-field bg-gray-100"
            value={`${formData.chemicalName || ''} (${formData.batchNumber || ''})`}
            readOnly
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="editHistoryAmount" className="block text-sm font-medium text-gray-700">Amount Used (Editable)</label>
            <input
              type="number"
              id="editHistoryAmount"
              className="mt-1 block w-full input-field"
              step="any"
              value={formData.amountUsed || ''}
              onChange={handleChange}
              required
            />
          </div>
          <div>
            <label htmlFor="editHistoryUnit" className="block text-sm font-medium text-gray-700">Unit</label>
            <select
              id="editHistoryUnit"
              className="mt-1 block w-full input-field"
              value={formData.unit || 'g'}
              onChange={handleChange}
              required
            >
              <option value="mg">mg</option>
              <option value="g">g</option>
              <option value="mL">mL</option>
              <option value="L">L</option>
              <option value="kg">kg</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="editHistoryTestName" className="block text-sm font-medium text-gray-700">Test / Product Name</label>
          <input
            type="text"
            id="editHistoryTestName"
            className="mt-1 block w-full input-field"
            value={formData.testName || ''}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label htmlFor="editHistoryBatchNumber" className="block text-sm font-medium text-gray-700">Batch Number</label>
          <input
            type="text"
            id="editHistoryBatchNumber"
            className="mt-1 block w-full input-field"
            value={formData.productBatchNumber || ''}
            onChange={handleChange}
            required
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

export default EditHistoryModal;