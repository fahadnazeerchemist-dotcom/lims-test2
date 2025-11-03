import React, { useState, useCallback, FormEvent } from 'react';
import Modal from '../ui/Modal';
import { useFirebase, addDocument } from '../../services/firebaseService';
import { Sample } from '../../types';
import { Timestamp } from 'firebase/firestore';

interface SampleRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveSuccess: () => void;
}

const SampleRegistrationModal: React.FC<SampleRegistrationModalProps> = ({ isOpen, onClose, onSaveSuccess }) => {
  const { db, currentUser } = useFirebase();
  const [formData, setFormData] = useState<Omit<Sample, 'id' | 'registrationDate' | 'status'>>({
    productName: '', batchNumber: '', stage: '', activity: '', remarks: '',
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id.replace('reg-', '')]: value }));
  }, []);

  const handleSubmit = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    if (!db || !currentUser) return;

    setIsLoading(true);
    try {
      const newSample: Omit<Sample, 'id'> = {
        ...formData,
        registrationDate: Timestamp.now(),
        status: 'Pending',
      };
      await addDocument(db, currentUser.uid, 'samples', newSample);
      setFormData({ productName: '', batchNumber: '', stage: '', activity: '', remarks: '' });
      onSaveSuccess();
    } catch (error) {
      console.error('Error registering sample:', error);
      alert('Failed to register sample. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [db, currentUser, formData, onSaveSuccess]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Register New Sample" className="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label htmlFor="reg-productName" className="block text-sm font-medium text-gray-700">Product Name</label><input type="text" id="reg-productName" className="mt-1 block w-full input-field" value={formData.productName} onChange={handleChange} required /></div>
          <div><label htmlFor="reg-batchNumber" className="block text-sm font-medium text-gray-700">Batch Number</label><input type="text" id="reg-batchNumber" className="mt-1 block w-full input-field" value={formData.batchNumber} onChange={handleChange} required /></div>
          <div><label htmlFor="reg-stage" className="block text-sm font-medium text-gray-700">Stage</label><input type="text" id="reg-stage" placeholder="e.g., Raw Material, Finished" className="mt-1 block w-full input-field" value={formData.stage} onChange={handleChange} /></div>
          <div><label htmlFor="reg-activity" className="block text-sm font-medium text-gray-700">Activity / Test</label><input type="text" id="reg-activity" placeholder="e.g., Assay, Dissolution" className="mt-1 block w-full input-field" value={formData.activity} onChange={handleChange} /></div>
          <div className="sm:col-span-2"><label htmlFor="reg-remarks" className="block text-sm font-medium text-gray-700">Remarks</label><input type="text" id="reg-remarks" className="mt-1 block w-full input-field" value={formData.remarks} onChange={handleChange} /></div>
        </div>
        <div className="flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={onClose} disabled={isLoading}>Cancel</button><button type="submit" className="btn-primary" disabled={isLoading}>{isLoading ? 'Saving...' : <><i className="fas fa-save mr-2"></i> Save Sample</>}</button></div>
      </form>
    </Modal>
  );
};

export default SampleRegistrationModal;