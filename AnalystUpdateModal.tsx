import React, { useState, useCallback, FormEvent, useEffect, useRef } from 'react';
import Modal from '../ui/Modal';
import { Sample } from '../../types';
import { LEDGER_PASSWORD } from '../../constants';
import { useFirebase } from '../../services/firebaseService';
import { useLabLedgerContext } from '../lab-ledger/LabLedgerContext';

interface AnalystUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  sample: Sample;
  onSave: (updatedSample: Partial<Sample>) => Promise<void>;
}

const AnalystUpdateModal: React.FC<AnalystUpdateModalProps> = ({ isOpen, onClose, sample, onSave }) => {
  const { db, toDDMMYYYY } = useFirebase();
  const { openTestUsageModal } = useLabLedgerContext();

  const [qcNumber, setQcNumber] = useState(sample.qcNumber || '');
  const [status, setStatus] = useState<Sample['status']>(sample.status === 'Pending' ? 'Testing in Progress' : sample.status);
  const [analystRemarks, setAnalystRemarks] = useState(sample.analystRemarks || '');
  const [isLoading, setIsLoading] = useState(false);

  // Determine if QC # input should be read-only based on existing QC number
  const isQcNumberReadOnly = useRef(!!sample.qcNumber);

  useEffect(() => {
    if (isOpen) {
      setQcNumber(sample.qcNumber || '');
      setStatus(sample.status === 'Pending' ? 'Testing in Progress' : sample.status);
      setAnalystRemarks(sample.analystRemarks || '');
      isQcNumberReadOnly.current = !!sample.qcNumber; // Reset read-only status on modal open
    }
  }, [isOpen, sample]);

  const handleSubmit = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    await onSave({ qcNumber, status, analystRemarks });
    setIsLoading(false);
  }, [qcNumber, status, analystRemarks, onSave]);

  const handleLogChemicals = useCallback(() => {
    const password = window.prompt('Please enter the password to log chemical usage:');
    if (password === LEDGER_PASSWORD) {
      // Pass sample product and batch info to the ledger's usage modal
      openTestUsageModal({ productName: sample.productName, batchNumber: sample.batchNumber });
      onClose(); // Close the analyst update modal after opening chemical usage modal
    } else {
      alert('Incorrect password. Chemical usage logging cancelled.');
    }
  }, [sample, openTestUsageModal, onClose]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Update Sample Status" className="max-w-2xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="analyst-qc-number" className="block text-sm font-medium text-gray-700">QC #</label>
            <input
              type="text"
              id="analyst-qc-number"
              className="mt-1 block w-full input-field"
              value={qcNumber}
              onChange={(e) => setQcNumber(e.target.value)}
              readOnly={isQcNumberReadOnly.current}
              placeholder={isQcNumberReadOnly.current ? '' : 'Enter QC Number'}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Product Name</label>
            <p className="mt-1 p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 min-h-[40px] flex items-center">{sample.productName}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Batch #</label>
            <p className="mt-1 p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 min-h-[40px] flex items-center">{sample.batchNumber}</p>
          </div>
          <div>
            <label htmlFor="analyst-status" className="block text-sm font-medium text-gray-700">Update Status</label>
            <select
              id="analyst-status"
              className="mt-1 block w-full input-field"
              value={status}
              onChange={(e) => setStatus(e.target.value as Sample['status'])}
            >
              <option value="Testing in Progress">Testing in Progress</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Pass">Pass</option>
              <option value="Fail">Fail</option>
              <option value="Resample">Resample</option>
              <option value="Approved">Approved</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="analyst-remarks" className="block text-sm font-medium text-gray-700">Analyst Remarks</label>
            <input
              type="text"
              id="analyst-remarks"
              className="mt-1 block w-full input-field"
              value={analystRemarks}
              onChange={(e) => setAnalystRemarks(e.target.value)}
            />
          </div>
        </div>

        <div className="flex justify-between items-center gap-3 mt-6">
          <button
            type="button"
            onClick={handleLogChemicals}
            className="btn-secondary bg-purple-100 text-purple-700 hover:bg-purple-200 text-sm px-4 py-2.5"
            disabled={isLoading}
          >
            <i className="fas fa-flask mr-2"></i> Log Chemical Usage
          </button>
          <div className="flex gap-3">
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
              {isLoading ? 'Saving...' : <><i className="fas fa-save mr-2"></i> Save Changes</>}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default AnalystUpdateModal;