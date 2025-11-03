import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Modal from '../ui/Modal';
import { useFirebase, fetchCollection, addDocument, updateDocument, deleteDocument } from '../../services/firebaseService';
import { SterilityEntry } from '../../types';
import SterilityModal from './SterilityModal';

const SterilityLog: React.FC = () => {
  const { db, currentUser, userProfile } = useFirebase();
  const [sterilityEntries, setSterilityEntries] = useState<SterilityEntry[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentEntry, setCurrentEntry] = useState<SterilityEntry | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');

  // --- THIS IS THE CORRECTED useEffect HOOK ---
  useEffect(() => {
    if (!db || !currentUser || !userProfile) return;

    const unsubscribe = fetchCollection<SterilityEntry>(db, userProfile.companyId, 'sterilityLog', setSterilityEntries, 'date');
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [db, currentUser, userProfile]);

  const filteredEntries = useMemo(() => {
    const lowerSearch = searchTerm.toLowerCase();
    return sterilityEntries.filter(entry =>
      entry.productName.toLowerCase().includes(lowerSearch) ||
      entry.batchNumber.toLowerCase().includes(lowerSearch) ||
      (entry.remarks?.toLowerCase() || '').includes(lowerSearch)
    ).sort((a, b) => {
      const [dA, mA, yA] = a.date.split('/').map(Number);
      const [dB, mB, yB] = b.date.split('/').map(Number);
      return new Date(yB, mB - 1, dB).getTime() - new Date(yA, mA - 1, dA).getTime();
    });
  }, [sterilityEntries, searchTerm]);

  const handleAddEntry = useCallback(() => {
    setCurrentEntry(null);
    setIsModalOpen(true);
  }, []);

  const handleEditEntry = useCallback((entry: SterilityEntry) => {
    setCurrentEntry(entry);
    setIsModalOpen(true);
  }, []);

  const handleDeleteEntry = useCallback(async (id: string) => {
    if (!db || !userProfile || !window.confirm('Are you sure you want to delete this log entry?')) return;
    await deleteDocument(db, userProfile.companyId, 'sterilityLog', id);
  }, [db, userProfile]);

  const handleSaveEntry = useCallback(async (entryData: Omit<SterilityEntry, 'id'>) => {
    if (!db || !userProfile) return;
    if (currentEntry) {
      await updateDocument(db, userProfile.companyId, 'sterilityLog', currentEntry.id, entryData);
    } else {
      await addDocument(db, userProfile.companyId, 'sterilityLog', entryData);
    }
    setIsModalOpen(false);
    setCurrentEntry(null);
  }, [db, userProfile, currentEntry]);

  // The rest of the component's logic remains the same...
  const getStatusBadgeClass = useCallback((status: string) => {
    switch (status) {
      case 'Pass': return 'bg-green-600';
      case 'Fail': return 'bg-red-600';
      case 'In-Progress': return 'bg-yellow-500 text-black';
      default: return 'bg-gray-500';
    }
  }, []);

  const printSterilityLog = useCallback(() => {
    document.body.classList.add('printing-sterility-log');
    window.print();
  }, []);

  useEffect(() => {
    const handleAfterPrint = () => document.body.classList.remove('printing-sterility-log');
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  return (
    <div className="sterility-log">
      <div className="text-center mb-6 py-3 bg-blue-600 text-white rounded-lg shadow-md"><h3 className="text-2xl font-bold">Sterility Test Record</h3></div>
      <div className="bg-white p-6 rounded-lg shadow-md">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6 no-print">
          <input type="text" id="sterility-search" placeholder="Search by Product or Batch..." className="input-field flex-grow max-w-lg" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          <div className="flex gap-3">
            <button onClick={handleAddEntry} className="btn-success flex items-center text-sm py-2.5 px-4"><i className="fas fa-plus mr-2"></i> Add New Test</button>
            <button onClick={printSterilityLog} className="btn-primary bg-cyan-600 hover:bg-cyan-700 flex items-center text-sm py-2.5 px-4"><i className="fas fa-print mr-2"></i> Print Log</button>
          </div>
        </div>
        <div className="overflow-x-auto rounded-lg shadow-md border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-800">
              <tr>
                <th className="table-header">Sr#</th><th className="table-header">Date</th><th className="table-header">Product Name</th><th className="table-header">Batch No.</th><th className="table-header">Activity</th>
                <th className="table-header">End Date</th><th className="table-header">Release Date</th><th className="table-header">Sterility Status</th><th className="table-header">BET Status</th>
                <th className="table-header">Remarks</th><th className="table-header w-24 no-print">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredEntries.length === 0 ? (
                <tr><td colSpan={11} className="table-cell text-center py-4 text-gray-500">No sterility entries found.</td></tr>
              ) : (
                filteredEntries.map((entry, index) => (
                  <tr key={entry.id} className="hover:bg-gray-100">
                    <td className="table-cell">{index + 1}</td><td className="table-cell">{entry.date}</td><td className="table-cell font-medium">{entry.productName}</td>
                    <td className="table-cell">{entry.batchNumber}</td><td className="table-cell">{entry.activity}</td><td className="table-cell">{entry.endDate || 'N/A'}</td>
                    <td className="table-cell">{entry.releaseDate || 'N/A'}</td>
                    <td className="table-cell"><span className={`px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(entry.sterilityStatus)} text-white`}>{entry.sterilityStatus}</span></td>
                    <td className="table-cell"><span className={`px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(entry.betStatus)} text-white`}>{entry.betStatus}</span></td>
                    <td className="table-cell">{entry.remarks || 'N/A'}</td>
                    <td className="table-cell no-print text-center">
                      <div className="flex items-center justify-center space-x-2">
                        <button onClick={() => handleEditEntry(entry)} className="btn-warning text-xs px-2 py-1.5"><i className="fas fa-edit"></i></button>
                        <button onClick={() => handleDeleteEntry(entry.id)} className="btn-danger text-xs px-2 py-1.5"><i className="fas fa-trash-alt"></i></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      <SterilityModal isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); setCurrentEntry(null); }} onSave={handleSaveEntry} initialData={currentEntry} />
    </div>
  );
};

export default SterilityLog;