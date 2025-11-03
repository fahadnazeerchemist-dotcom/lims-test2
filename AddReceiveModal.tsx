import React, { useState, useCallback, FormEvent, useEffect, useRef } from 'react';
import Modal from '../ui/Modal';
import { useFirebase, addDocument } from '../../services/firebaseService';
import { ChemicalBatch } from '../../types';
import flatpickr from 'flatpickr';

interface AddReceiveModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AddReceiveModal: React.FC<AddReceiveModalProps> = ({ isOpen, onClose }) => {
  const { db, currentUser } = useFirebase();
  const [formData, setFormData] = useState<Omit<ChemicalBatch, 'fb_id'>>({
    id: 0, name: '', batchNumber: '', expiryDate: '', cas: '',
    quantity: 0, baseUnit: 'g', reorderLevel: 0, location: 'Chemical Room', status: 'OK'
  });
  const [isLoading, setIsLoading] = useState(false);
  const expiryDatePickerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setFormData({
        id: 0, name: '', batchNumber: '', expiryDate: '', cas: '',
        quantity: 0, baseUnit: 'g', reorderLevel: 0, location: 'Chemical Room', status: 'OK'
      });
      if (expiryDatePickerRef.current) {
        flatpickr(expiryDatePickerRef.current, {
          dateFormat: "Y-m-d",
          minDate: "today",
          defaultDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
          onChange: (selectedDates, dateStr) => setFormData(prev => ({ ...prev, expiryDate: dateStr })),
        });
      }
    }
  }, [isOpen]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { id, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [id.replace('stock', '').toLowerCase()]: type === 'number' ? parseFloat(value) || 0 : value,
    }));
  }, []);

  const handleSubmit = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    if (!db || !currentUser) return;

    setIsLoading(true);
    try {
      await addDocument(db, currentUser.uid, 'chemicalBatches', formData);
      onClose();
    } catch (error) {
      console.error('Error adding chemical batch:', error);
      alert('Failed to add chemical batch. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [db, currentUser, formData, onClose]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add New Chemical Batch" className="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label htmlFor="stockId" className="block text-sm font-medium text-gray-700">Chemical ID</label><input type="number" id="stockId" className="mt-1 block w-full input-field" placeholder="e.g., 101" value={formData.id === 0 ? '' : formData.id} onChange={handleChange} min={1} required /></div>
          <div><label htmlFor="stockName" className="block text-sm font-medium text-gray-700">Chemical Name</label><input type="text" id="stockName" className="mt-1 block w-full input-field" placeholder="e.g., Sodium Chloride" value={formData.name} onChange={handleChange} required /></div>
          <div><label htmlFor="stockBatchNumber" className="block text-sm font-medium text-gray-700">Batch Number</label><input type="text" id="stockBatchNumber" className="mt-1 block w-full input-field" placeholder="e.g., B202501" value={formData.batchNumber} onChange={handleChange} required /></div>
          <div><label htmlFor="stockExpiryDate" className="block text-sm font-medium text-gray-700">Expiry Date</label><input type="text" id="stockExpiryDate" ref={expiryDatePickerRef} className="mt-1 block w-full input-field border-blue-400 bg-blue-50" required /></div>
          <div><label htmlFor="stockCas" className="block text-sm font-medium text-gray-700">CAS Number</label><input type="text" id="stockCas" className="mt-1 block w-full input-field" placeholder="e.g., 7647-14-5" value={formData.cas} onChange={handleChange} /></div>
          <div><label htmlFor="stockQuantity" className="block text-sm font-medium text-gray-700">Quantity Received</label><input type="number" id="stockQuantity" className="mt-1 block w-full input-field" value={formData.quantity === 0 ? '' : formData.quantity} onChange={handleChange} min={0} step="any" required /></div>
          <div><label htmlFor="stockBaseUnit" className="block text-sm font-medium text-gray-700">Unit</label><select id="stockBaseUnit" className="mt-1 block w-full input-field" value={formData.baseUnit} onChange={handleChange} required><option value="kg">kg</option><option value="g">g</option><option value="L">L</option><option value="mL">mL</option></select></div>
          <div><label htmlFor="stockReorderLevel" className="block text-sm font-medium text-gray-700">Low Stock Level</label><input type="number" id="stockReorderLevel" className="mt-1 block w-full input-field" value={formData.reorderLevel === 0 ? '' : formData.reorderLevel} onChange={handleChange} min={0} step="any" required /></div>
          <div className="sm:col-span-2"><label htmlFor="stockLocation" className="block text-sm font-medium text-gray-700">Storage Location</label><input type="text" id="stockLocation" className="mt-1 block w-full input-field" value={formData.location} onChange={handleChange} /></div>
        </div>
        <div className="flex justify-end gap-3 mt-6"><button type="button" className="btn-secondary" onClick={onClose} disabled={isLoading}>Cancel</button><button type="submit" className="btn-primary" disabled={isLoading}>{isLoading ? 'Adding...' : 'Add New Batch'}</button></div>
      </form>
    </Modal>
  );
};

export default AddReceiveModal;