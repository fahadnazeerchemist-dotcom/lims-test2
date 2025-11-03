import React, { useState, useEffect, useCallback, useMemo } from 'react';
import ManagerView from './ManagerView';
import AnalystWorkbench from './AnalystWorkbench';
import SampleRegistrationModal from './SampleRegistrationModal';
import AnalystUpdateModal from './AnalystUpdateModal';
import { useFirebase, fetchCollection, updateDocument } from '../../services/firebaseService';
import { Sample } from '../../types';
import { LabLedgerProvider } from '../lab-ledger/LabLedgerContext';

type DailyActivityView = 'manager' | 'analyst';

const DailyActivityReportContent: React.FC = () => {
  const { db, currentUser, userProfile, toYYYYMMDD, toDDMMYYYY } = useFirebase();
  const [samples, setSamples] = useState<Sample[]>([]);
  const [activeView, setActiveView] = useState<DailyActivityView>('manager');
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isAnalystUpdateModalOpen, setIsAnalystUpdateModalOpen] = useState(false);
  const [selectedSample, setSelectedSample] = useState<Sample | null>(null);
  const [filterDate, setFilterDate] = useState<string>('');
  const [managerSearchTerm, setManagerSearchTerm] = useState<string>('');
  const [analystSearchTerm, setAnalystSearchTerm] = useState<string>('');

  // --- THIS IS THE CORRECTED useEffect HOOK ---
  useEffect(() => {
    if (!db || !currentUser || !userProfile) return;

    const unsubscribe = fetchCollection(db, userProfile.companyId, 'samples', setSamples, 'registrationDate');
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [db, currentUser, userProfile]);

  const handleRegisterSampleSuccess = useCallback(() => {
    setIsRegisterModalOpen(false);
  }, []);

  const handleAnalystUpdate = useCallback((sample: Sample) => {
    setSelectedSample(sample);
    setIsAnalystUpdateModalOpen(true);
  }, []);

  const handleSaveAnalystUpdate = useCallback(async (updatedSample: Partial<Sample>) => {
    if (!db || !currentUser || !userProfile || !selectedSample?.id) return;

    const currentStatus = selectedSample.status;
    const newStatus = updatedSample.status;
    const dataToUpdate: Partial<Sample> = {
      ...updatedSample,
      releaseDate: newStatus === 'Approved' ? new Date() : selectedSample.releaseDate,
      testingStartDate: (newStatus === 'Testing in Progress' && currentStatus === 'Pending' && !selectedSample.testingStartDate)
        ? new Date()
        : selectedSample.testingStartDate,
    };

    const success = await updateDocument(db, userProfile.companyId, 'samples', selectedSample.id, dataToUpdate);
    if (success) {
      setIsAnalystUpdateModalOpen(false);
      setSelectedSample(null);
    } else {
      alert('Failed to save changes. Please try again.');
    }
  }, [db, currentUser, userProfile, selectedSample]);

  // The rest of the component's logic remains the same...
  const filteredManagerSamples = useMemo(() => {
    let filtered = samples;
    if (filterDate) {
      filtered = samples.filter(s => s.status === 'Approved' && toYYYYMMDD(s.releaseDate) === filterDate);
    } else {
      filtered = samples.filter(s => s.status !== 'Approved');
    }
    const lowerSearch = managerSearchTerm.toLowerCase();
    return filtered.filter(s =>
      s.productName.toLowerCase().includes(lowerSearch) ||
      s.batchNumber.toLowerCase().includes(lowerSearch) ||
      (s.qcNumber?.toLowerCase() || '').includes(lowerSearch)
    );
  }, [samples, filterDate, managerSearchTerm, toYYYYMMDD]);

  const filteredAnalystSamples = useMemo(() => {
    const lowerSearch = analystSearchTerm.toLowerCase();
    return samples.filter(s =>
      (s.status === 'Pending' || s.status === 'Testing in Progress') &&
      (s.productName.toLowerCase().includes(lowerSearch) || s.batchNumber.toLowerCase().includes(lowerSearch))
    );
  }, [samples, analystSearchTerm]);

  const uniqueHistoryDates = useMemo(() => (
    Array.from(new Set(samples.filter(s => s.status === 'Approved' && s.releaseDate).map(s => toYYYYMMDD(s.releaseDate))))
         .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())
  ), [samples, toYYYYMMDD]);

  const handlePrintDailySummary = useCallback(() => {
    document.body.classList.add('printing-daily-summary');
    window.print();
  }, []);

  useEffect(() => {
    const handleAfterPrint = () => document.body.classList.remove('printing-daily-summary');
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  return (
    <div className="daily-activity-report">
      <div className="text-center mb-6 py-3 bg-blue-600 text-white rounded-lg shadow-md"><h3 className="text-2xl font-bold">Daily Activity Workflow</h3></div>
      <div className="flex flex-wrap gap-3 mb-6 border-b border-gray-200 pb-4 no-print items-center">
        <button className={`flex-1 min-w-[150px] px-4 py-2 rounded-lg transition-all duration-200 ${activeView === 'manager' ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-200 text-gray-800 hover:bg-gray-300'}`} onClick={() => { setActiveView('manager'); setFilterDate(''); setManagerSearchTerm(''); }}><i className="fas fa-user-tie mr-2"></i> Manager Dashboard</button>
        <button className={`flex-1 min-w-[150px] px-4 py-2 rounded-lg transition-all duration-200 ${activeView === 'analyst' ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-200 text-gray-800 hover:bg-gray-300'}`} onClick={() => { setActiveView('analyst'); setAnalystSearchTerm(''); }}><i className="fas fa-user-cog mr-2"></i> Analyst Workbench</button>
        <button className="ml-auto btn-primary bg-cyan-600 hover:bg-cyan-700 text-sm px-4 py-2.5" onClick={handlePrintDailySummary}><i className="fas fa-print mr-2"></i> Print Daily Summary</button>
      </div>
      {activeView === 'manager' && <ManagerView samples={filteredManagerSamples} onRegisterSample={() => setIsRegisterModalOpen(true)} onSelectHistoryDate={setFilterDate} uniqueHistoryDates={uniqueHistoryDates} currentFilterDate={filterDate} toDDMMYYYY={toDDMMYYYY} managerSearchTerm={managerSearchTerm} setManagerSearchTerm={setManagerSearchTerm} />}
      {activeView === 'analyst' && <AnalystWorkbench samples={filteredAnalystSamples} onUpdateSample={handleAnalystUpdate} analystSearchTerm={analystSearchTerm} setAnalystSearchTerm={setAnalystSearchTerm} />}
      <SampleRegistrationModal isOpen={isRegisterModalOpen} onClose={() => setIsRegisterModalOpen(false)} onSaveSuccess={handleRegisterSampleSuccess} />
      {selectedSample && <AnalystUpdateModal isOpen={isAnalystUpdateModalOpen} onClose={() => setIsAnalystUpdateModalOpen(false)} sample={selectedSample} onSave={handleSaveAnalystUpdate} />}
    </div>
  );
};

// Wrap with LabLedgerProvider so AnalystUpdateModal can open the chemical usage modal
const DailyActivityReport: React.FC = () => (
  <LabLedgerProvider>
    <DailyActivityReportContent />
  </LabLedgerProvider>
);

export default DailyActivityReport;