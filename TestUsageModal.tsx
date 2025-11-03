import React, { useState, useCallback, FormEvent, useEffect } from 'react';
import Modal from '../ui/Modal';
import { useFirebase, addDocument, updateDocument } from '../../services/firebaseService';
import { ChemicalBatch, ChemicalTransaction } from '../../types';
import { Timestamp } from 'firebase/firestore';

interface ChemicalEntryFormData {
  chemicalId: string;
  chemicalName: string;
  chemicalFbId: string;
  chemicalBatchNumber: string;
  amountUsed: number;
  unit: 'mg' | 'g' | 'mL' | 'L' | 'kg';
}

interface TestUsageModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: { productName: string; batchNumber: string } | null;
  allChemicalBatches: ChemicalBatch[];
}

const TestUsageModal: React.FC<TestUsageModalProps> = ({ isOpen, onClose, initialData, allChemicalBatches }) => {
  const { db, currentUser } = useFirebase();
  const [testName, setTestName] = useState(initialData?.productName || '');
  const [productBatchNumber, setProductBatchNumber] = useState(initialData?.batchNumber || '');
  const [chemicalEntries, setChemicalEntries] = useState<ChemicalEntryFormData[]>([{
    chemicalId: '', chemicalName: '', chemicalFbId: '', chemicalBatchNumber: '', amountUsed: 0, unit: 'mg',
  }]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTestName(initialData?.productName || '');
      setProductBatchNumber(initialData?.batchNumber || '');
      setChemicalEntries([{ chemicalId: '', chemicalName: '', chemicalFbId: '', chemicalBatchNumber: '', amountUsed: 0, unit: 'mg' }]);
    }
  }, [isOpen, initialData]);

  const addChemicalRow = useCallback(() => {
    setChemicalEntries((prev) => ([...prev, { chemicalId: '', chemicalName: '', chemicalFbId: '', chemicalBatchNumber: '', amountUsed: 0, unit: 'mg' }]));
  }, []);

  const removeChemicalRow = useCallback((index: number) => {
    setChemicalEntries((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleChemicalEntryChange = useCallback((index: number, field: keyof ChemicalEntryFormData, value: any) => {
    setChemicalEntries((prev) => {
      const newEntries = [...prev];
      const entry = { ...newEntries[index], [field]: value };

      if (field === 'chemicalId') {
        const chemicalIdNum = parseInt(value, 10);
        const matchingBatches = allChemicalBatches.filter(b => b.id === chemicalIdNum && b.quantity > 0);
        if (matchingBatches.length > 0) {
          entry.chemicalName = matchingBatches[0].name;
          entry.chemicalFbId = matchingBatches[0].fb_id;
          entry.chemicalBatchNumber = matchingBatches[0].batchNumber;
          entry.unit = matchingBatches[0].baseUnit as ChemicalEntryFormData['unit'];
        } else {
          entry.chemicalName = 'Not Found / Out of Stock';
          entry.chemicalFbId = '';
          entry.chemicalBatchNumber = '';
        }
      }
      newEntries[index] = entry;
      return newEntries;
    });
  }, [allChemicalBatches]);

  const convertToBaseUnit = useCallback((amount: number, unit: ChemicalEntryFormData['unit'], baseUnit: ChemicalBatch['baseUnit']) => {
    if (unit === baseUnit) return amount;
    const toGram = (val: number, u: string) => (u === 'mg' ? val * 0.001 : u === 'kg' ? val * 1000 : val);
    const toLiter = (val: number, u: string) => (u === 'mL' ? val * 0.001 : val);

    if (['g', 'kg', 'mg'].includes(baseUnit)) {
      const amountInG = toGram(amount, unit);
      return baseUnit === 'kg' ? amountInG * 0.001 : amountInG;
    }
    if (['L', 'mL'].includes(baseUnit)) {
      const amountInL = toLiter(amount, unit);
      return baseUnit === 'mL' ? amountInL * 1000 : amountInL;
    }
    return null;
  }, []);

  const handleSubmit = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    if (!db || !currentUser) return;
    setIsLoading(true);

    try {
      for (const entry of chemicalEntries) {
        if (!entry.chemicalFbId || !entry.amountUsed || entry.amountUsed <= 0) throw new Error('Please fill all chemical fields with valid amounts.');

        const batch = allChemicalBatches.find(b => b.fb_id === entry.chemicalFbId);
        if (!batch) throw new Error(`Batch ID ${entry.chemicalFbId} not found.`);

        const amountToDeduct = convertToBaseUnit(entry.amountUsed, entry.unit, batch.baseUnit);
        if (amountToDeduct === null || amountToDeduct > batch.quantity) throw new Error(`Insufficient quantity for ${batch.name} (${batch.batchNumber}).`);

        await updateDocument(db, currentUser.uid, 'chemicalBatches', batch.fb_id, {
          quantity: batch.quantity - amountToDeduct,
        });

        const newTransaction: Omit<ChemicalTransaction, 'id'> = {
          date: Timestamp.now(), chemicalFbId: entry.chemicalFbId, chemicalName: batch.name, batchNumber: batch.batchNumber,
          amountUsed: entry.amountUsed, unit: entry.unit, testName, productBatchNumber,
        };
        await addDocument(db, currentUser.uid, 'chemicalTransactions', newTransaction);
      }
      onClose();
    } catch (error: any) {
      alert(`Failed to record usage: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  }, [db, currentUser, chemicalEntries, allChemicalBatches, testName, productBatchNumber, onClose, convertToBaseUnit]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Record Usage for a Test / Batch" className="max-w-3xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label htmlFor="testName" className="block text-sm font-medium text-gray-700">Product / Test Name</label><input type="text" id="testName" className="mt-1 block w-full input-field" value={testName} onChange={(e) => setTestName(e.target.value)} required /></div>
          <div><label htmlFor="productBatchNumber" className="block text-sm font-medium text-gray-700">Batch Number (of Product)</label><input type="text" id="productBatchNumber" className="mt-1 block w-full input-field" value={productBatchNumber} onChange={(e) => setProductBatchNumber(e.target.value)} required /></div>
        </div>

        <h3 className="text-lg font-bold text-gray-800 mt-6 mb-4">Chemicals Used</h3>
        <div id="chemical-entry-container" className="border border-gray-200 rounded-lg p-4 space-y-4 max-h-72 overflow-y-auto bg-gray-50 shadow-inner">
          {chemicalEntries.map((entry, index) => (
            <div key={index} className="grid grid-cols-12 gap-3 items-end">
              <div className="col-span-2"><label className="text-xs font-medium">Chem ID</label><input type="number" className="mt-1 input-field" value={entry.chemicalId} onChange={(e) => handleChemicalEntryChange(index, 'chemicalId', e.target.value)} required /></div>
              <div className="col-span-3"><label className="text-xs font-medium">Batch</label><select className="mt-1 input-field" value={entry.chemicalFbId} onChange={(e) => { const b = allChemicalBatches.find(b => b.fb_id === e.target.value); if (b) { handleChemicalEntryChange(index, 'chemicalFbId', b.fb_id); handleChemicalEntryChange(index, 'chemicalBatchNumber', b.batchNumber); handleChemicalEntryChange(index, 'unit', b.baseUnit as any); } }} required disabled={!entry.chemicalName || entry.chemicalName.startsWith('Not Found')}><option value="">Select Batch</option>{allChemicalBatches.filter(b => b.id === parseInt(entry.chemicalId, 10) && b.quantity > 0).map(b => (<option key={b.fb_id} value={b.fb_id}>{b.batchNumber} ({b.quantity.toFixed(2)} {b.baseUnit})</option>))}</select></div>
              <div className="col-span-2"><label className="text-xs font-medium">Amount Used</label><input type="number" className="mt-1 input-field" step="any" min="0" value={entry.amountUsed || ''} onChange={(e) => handleChemicalEntryChange(index, 'amountUsed', parseFloat(e.target.value))} required /></div>
              <div className="col-span-2"><label className="text-xs font-medium">Unit</label><select className="mt-1 input-field" value={entry.unit} onChange={(e) => handleChemicalEntryChange(index, 'unit', e.target.value as any)}><option value="mg">mg</option><option value="g">g</option><option value="mL">mL</option><option value="L">L</option><option value="kg">kg</option></select></div>
              <div className="col-span-3 text-right flex items-end">
                <input type="text" className="mt-1 input-field bg-gray-100 w-full" value={entry.chemicalName} readOnly placeholder="Chemical Name" />
                {chemicalEntries.length > 1 && <button type="button" onClick={() => removeChemicalRow(index)} className="btn-danger p-2 h-10 w-10 ml-2 flex-shrink-0">&times;</button>}
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={addChemicalRow} className="btn-secondary text-sm px-4 py-2.5 flex items-center justify-center"><i className="fas fa-plus mr-2"></i> Add Chemical</button>

        <div className="flex justify-end gap-3 mt-6"><button type="button" className="btn-secondary" onClick={onClose} disabled={isLoading}>Cancel</button><button type="submit" className="btn-primary" disabled={isLoading}>{isLoading ? 'Submitting...' : 'Submit & Deduct All'}</button></div>
      </form>
    </Modal>
  );
};

export default TestUsageModal;