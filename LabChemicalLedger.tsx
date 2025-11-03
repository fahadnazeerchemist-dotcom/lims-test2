import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useFirebase, fetchCollection, fetchChemicalBatches, deleteDocument } from '../../services/firebaseService';
import { ChemicalBatch, ChemicalTransaction } from '../../types';
import { EXPIRY_WARNING_DAYS, LEDGER_PASSWORD } from '../../constants';
import AddReceiveModal from './AddReceiveModal';
import TestUsageModal from './TestUsageModal';
import EditChemicalModal from './EditChemicalModal';
import EditHistoryModal from './EditHistoryModal';
import { LabLedgerProvider, useLabLedgerContext } from './LabLedgerContext';

const LabChemicalLedgerContent: React.FC = () => {
  const { db, currentUser, userProfile, toDDMMYYYY } = useFirebase();
  const {
    openAddReceiveModal, openTestUsageModal, openEditChemicalModal, openEditHistoryModal,
    isAddReceiveModalOpen, closeAddReceiveModal, isTestUsageModalOpen, closeTestUsageModal,
    isEditChemicalModalOpen, closeEditChemicalModal, isEditHistoryModalOpen, closeEditHistoryModal,
    initialTestUsageData, selectedChemicalBatch, selectedTransaction,
  } = useLabLedgerContext();

  const [batches, setBatches] = useState<ChemicalBatch[]>([]);
  const [transactions, setTransactions] = useState<ChemicalTransaction[]>([]);
  const [inventorySearchTerm, setInventorySearchTerm] = useState<string>('');
  const [historySearchTerm, setHistorySearchTerm] = useState<string>('');

  // --- THIS IS THE CORRECTED useEffect HOOK ---
  useEffect(() => {
    if (!db || !currentUser || !userProfile) return;

    const unsubscribeBatches = fetchChemicalBatches(db, userProfile.companyId, setBatches, 'id');
    const unsubscribeTransactions = fetchCollection<ChemicalTransaction>(db, userProfile.companyId, 'chemicalTransactions', setTransactions, 'date');

    return () => {
      if (unsubscribeBatches) unsubscribeBatches();
      if (unsubscribeTransactions) unsubscribeTransactions();
    };
  }, [db, currentUser, userProfile]);

  // The rest of the component's logic remains the same...
  const groupedInventory = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    type GroupedChemicalInfo = { id: number; name: string; cas: string; totalQuantity: number; locations: Set<string>; baseUnit: ChemicalBatch['baseUnit']; batches: ChemicalBatch[]; status: string; };
    return batches.reduce((acc: { [key: number]: GroupedChemicalInfo }, item) => {
      if (!acc[item.id]) {
        acc[item.id] = { id: item.id, name: item.name, cas: item.cas, totalQuantity: 0, locations: new Set(), baseUnit: item.baseUnit, batches: [], status: 'OK' };
      }
      acc[item.id].totalQuantity += item.quantity;
      acc[item.id].locations.add(item.location);
      acc[item.id].batches.push(item);
      const expiryDate = item.expiryDate ? new Date(item.expiryDate) : null;
      const daysUntilExpiry = expiryDate ? Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)) : Infinity;
      let currentStatus = 'OK';
      if (expiryDate && expiryDate < today) { currentStatus = 'Expired'; }
      else if (item.quantity <= 0) { currentStatus = 'Out of Stock'; }
      else if (daysUntilExpiry <= EXPIRY_WARNING_DAYS) { currentStatus = 'Expiring'; }
      else if (item.quantity <= item.reorderLevel) { currentStatus = 'Low Stock'; }
      const statusPriority = ['Expired', 'Out of Stock', 'Expiring', 'Low Stock', 'OK'];
      if (statusPriority.indexOf(currentStatus) < statusPriority.indexOf(acc[item.id].status)) {
        acc[item.id].status = currentStatus;
      }
      return acc;
    }, {});
  }, [batches]);

  const filteredGroupedInventory = useMemo(() => {
    const lowerSearch = inventorySearchTerm.toLowerCase();
    return Object.values(groupedInventory).filter(group =>
      group.name.toLowerCase().includes(lowerSearch) || group.id.toString().includes(lowerSearch) || (group.cas?.toLowerCase() || '').includes(lowerSearch)
    ).sort((a, b) => a.id - b.id);
  }, [groupedInventory, inventorySearchTerm]);

  const filteredTransactions = useMemo(() => {
    const lowerSearch = historySearchTerm.toLowerCase();
    return transactions.filter(tx =>
      tx.chemicalName.toLowerCase().includes(lowerSearch) || tx.batchNumber.toLowerCase().includes(lowerSearch) ||
      tx.testName.toLowerCase().includes(lowerSearch) || tx.productBatchNumber.toLowerCase().includes(lowerSearch)
    );
  }, [transactions, historySearchTerm]);

  const getGroupStatusBadgeClass = useCallback((status: string) => {
    switch (status) {
        case 'Expired': return 'bg-red-600';
        case 'Out of Stock': return 'bg-gray-700';
        case 'Expiring': return 'bg-yellow-500 text-black';
        case 'Low Stock': return 'bg-orange-500';
        default: return 'bg-green-600';
    }
  }, []);

  const handleDeleteChemicalBatch = useCallback(async (fb_id: string) => {
    if (!userProfile || !window.confirm('Are you sure you want to delete this chemical batch?')) return;
    if (window.prompt('Enter password to confirm deletion:') !== LEDGER_PASSWORD) { alert('Incorrect password.'); return; }
    await deleteDocument(db, userProfile.companyId, 'chemicalBatches', fb_id);
  }, [db, userProfile]);

  const handleDeleteTransaction = useCallback(async (id: string) => {
    if (!userProfile || !window.confirm('Are you sure you want to delete this usage history entry?')) return;
    if (window.prompt('Enter password to confirm deletion:') !== LEDGER_PASSWORD) { alert('Incorrect password.'); return; }
    await deleteDocument(db, userProfile.companyId, 'chemicalTransactions', id);
  }, [db, userProfile]);

  const handlePrint = useCallback((reportType: string) => {
    document.body.classList.add(`printing-ledger-${reportType.replace(/\s+/g, '-').toLowerCase()}`);
    window.print();
  }, []);

  useEffect(() => {
    const handleAfterPrint = () => document.body.className = document.body.className.replace(/printing-ledger-[a-z-]+/g, '');
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  return (
    <div className="lab-chemical-ledger">
      <div className="text-center mb-6 py-3 bg-blue-600 text-white rounded-lg shadow-md"><h3 className="text-2xl font-bold">Lab Chemical Ledger</h3></div>
      <div className="bg-white p-6 rounded-lg shadow-md">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mb-6 p-4 bg-blue-50 rounded-lg shadow-inner no-print">
          <button onClick={() => openTestUsageModal()} className="btn-primary"><i className="fas fa-flask mr-2"></i> Record Usage</button>
          <button onClick={openAddReceiveModal} className="btn-success"><i className="fas fa-plus mr-2"></i> Add New Batch</button>
          <button onClick={() => handlePrint('Master Inventory')} className="btn-primary bg-cyan-600 hover:bg-cyan-700"><i className="fas fa-print mr-2"></i> Print Inventory</button>
        </div>
        <h3 className="text-xl font-bold text-gray-800 mt-8 mb-4">Current Inventory</h3>
        <input type="text" placeholder="Search Inventory by Name or ID..." className="input-field mb-6 no-print" value={inventorySearchTerm} onChange={(e) => setInventorySearchTerm(e.target.value)} />
        <div className="overflow-x-auto rounded-lg shadow-md border border-gray-200 mb-8">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-800">
              <tr>
                <th className="table-header w-24">ID</th><th className="table-header">Chemical Name</th><th className="table-header">Total Quantity</th>
                <th className="table-header">Locations</th><th className="table-header">Overall Status</th><th className="table-header w-24 no-print">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredGroupedInventory.length === 0 ? (
                <tr><td colSpan={6} className="table-cell text-center py-4 text-gray-500">No inventory found.</td></tr>
              ) : ( filteredGroupedInventory.map((group) => (
                  <React.Fragment key={group.id}>
                    <tr className="bg-gray-50 font-semibold"><td className="table-cell">{group.id}</td><td className="table-cell font-medium">{group.name}</td><td className="table-cell">{group.totalQuantity.toFixed(4)} {group.baseUnit}</td><td className="table-cell">{Array.from(group.locations).join(', ')}</td><td className="table-cell"><span className={`px-2.5 py-1 text-xs font-semibold rounded-full text-white ${getGroupStatusBadgeClass(group.status)}`}>{group.status}</span></td><td className="table-cell no-print"></td></tr>
                    {group.batches.map(item => <tr key={item.fb_id} className="text-sm"><td className="table-cell pl-8" colSpan={2}>Batch: <strong>{item.batchNumber}</strong> | Expiry: {toDDMMYYYY(new Date(item.expiryDate))}</td><td className="table-cell">Qty: {item.quantity.toFixed(4)} {item.baseUnit}</td><td className="table-cell" colSpan={2}>Location: {item.location}</td><td className="table-cell no-print text-center"><div className="flex justify-center space-x-2"><button onClick={() => openEditChemicalModal(item)} className="btn-warning text-xs px-2 py-1.5"><i className="fas fa-edit"></i></button><button onClick={() => handleDeleteChemicalBatch(item.fb_id)} className="btn-danger text-xs px-2 py-1.5"><i className="fas fa-trash-alt"></i></button></div></td></tr>)}
                  </React.Fragment>
              )))}
            </tbody>
          </table>
        </div>
        <h3 className="text-xl font-bold text-gray-800 mt-8 mb-4">Usage History Log</h3>
        <input type="text" placeholder="Search Usage History..." className="input-field mb-6 no-print" value={historySearchTerm} onChange={(e) => setHistorySearchTerm(e.target.value)} />
        <div className="overflow-x-auto rounded-lg shadow-md border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-800">
                    <tr><th className="table-header">Date</th><th className="table-header">Chemical</th><th className="table-header">Amount Used</th><th className="table-header">Test</th><th className="table-header">Product Batch #</th><th className="table-header w-24 no-print">Actions</th></tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {filteredTransactions.length === 0 ? (<tr><td colSpan={6} className="table-cell text-center py-4 text-gray-500">No usage history.</td></tr>) : (filteredTransactions.map(tx => (<tr key={tx.id}><td className="table-cell">{toDDMMYYYY(tx.date)}</td><td className="table-cell font-medium">{tx.chemicalName} ({tx.batchNumber})</td><td className="table-cell">{tx.amountUsed} {tx.unit}</td><td className="table-cell">{tx.testName}</td><td className="table-cell">{tx.productBatchNumber}</td><td className="table-cell no-print text-center"><div className="flex justify-center space-x-2"><button onClick={() => openEditHistoryModal(tx)} className="btn-warning text-xs px-2 py-1.5"><i className="fas fa-edit"></i></button><button onClick={() => handleDeleteTransaction(tx.id)} className="btn-danger text-xs px-2 py-1.5"><i className="fas fa-trash-alt"></i></button></div></td></tr>)))}
                </tbody>
            </table>
        </div>
      </div>
      <AddReceiveModal isOpen={isAddReceiveModalOpen} onClose={closeAddReceiveModal} />
      <TestUsageModal isOpen={isTestUsageModalOpen} onClose={closeTestUsageModal} initialData={initialTestUsageData} allChemicalBatches={batches} />
      {selectedChemicalBatch && <EditChemicalModal isOpen={isEditChemicalModalOpen} onClose={closeEditChemicalModal} chemicalBatch={selectedChemicalBatch} />}
      {selectedTransaction && <EditHistoryModal isOpen={isEditHistoryModalOpen} onClose={closeEditHistoryModal} transaction={selectedTransaction} />}
    </div>
  );
};

const LabChemicalLedger: React.FC = () => (<LabLedgerProvider><LabChemicalLedgerContent /></LabLedgerProvider>);

export default LabChemicalLedger;