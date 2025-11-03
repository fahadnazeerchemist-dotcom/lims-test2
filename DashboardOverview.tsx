import React, { useEffect, useState, useMemo } from 'react';
import { useFirebase, fetchCollection, fetchChemicalBatches } from '../services/firebaseService';
import { Sample, SterilityEntry, ChemicalBatch, LabelHistoryEntry, StabilityStudy } from '../types';
import { TabId } from '../App';

interface DashboardOverviewProps {
  setActiveTab?: (tab: TabId) => void;
}

const DashboardOverview: React.FC<DashboardOverviewProps> = ({ setActiveTab }) => {
  const { db, currentUser, userProfile, getTimestampMillis } = useFirebase();

  const [samples, setSamples] = useState<Sample[]>([]);
  const [sterilityEntries, setSterilityEntries] = useState<SterilityEntry[]>([]);
  const [chemicalBatches, setChemicalBatches] = useState<ChemicalBatch[]>([]);
  const [labelHistoryEntries, setLabelHistoryEntries] = useState<LabelHistoryEntry[]>([]);
  const [stabilityStudies, setStabilityStudies] = useState<StabilityStudy[]>([]);

  useEffect(() => {
    // Wait until the user profile with the companyId is loaded
    if (!db || !currentUser || !userProfile) return;

    const unsubSamples = fetchCollection(db, userProfile.companyId, 'samples', setSamples, 'registrationDate');
    const unsubSterility = fetchCollection(db, userProfile.companyId, 'sterilityLog', setSterilityEntries, 'date');
    const unsubChemicalBatches = fetchChemicalBatches(db, userProfile.companyId, setChemicalBatches, 'id');
    const unsubLabelHistory = fetchCollection(db, userProfile.companyId, 'labelHistory', setLabelHistoryEntries, 'createdAt');

    // Stability remains local for now but is user-specific
    const storedStudies = localStorage.getItem(`stabilityStudies_${userProfile.companyId}`);
    if (storedStudies) {
      try {
        setStabilityStudies(JSON.parse(storedStudies));
      } catch (e) {
        console.error("Failed to parse stability studies from localStorage.");
        setStabilityStudies([]);
      }
    } else {
      setStabilityStudies([]);
    }

    // Cleanup function to unsubscribe from listeners when the component unmounts
    return () => {
      unsubSamples();
      unsubSterility();
      unsubChemicalBatches();
      unsubLabelHistory();
    };
  }, [db, currentUser, userProfile]);

  // The rest of the component's logic remains the same...
  const dailyActivitySummary = useMemo(() => {
    const pendingSamples = samples.filter(s => s.status === 'Pending').length;
    const inProgressSamples = samples.filter(s => s.status === 'Testing in Progress').length;
    const latestSample = samples[0];
    return { pendingSamples, inProgressSamples, latestSample };
  }, [samples]);

  const sterilityLogSummary = useMemo(() => {
    const inProgressTests = sterilityEntries.filter(e => e.sterilityStatus === 'In-Progress' || e.betStatus === 'In-Progress').length;
    const latestEntry = sterilityEntries[0];
    return { inProgressTests, latestEntry };
  }, [sterilityEntries]);

  const chemicalLedgerSummary = useMemo(() => {
    const lowStockChemicals = chemicalBatches.filter(b => b.quantity <= b.reorderLevel && b.quantity > 0).length;
    const outOfStockChemicals = chemicalBatches.filter(b => b.quantity <= 0).length;
    const totalUniqueChemicals = new Set(chemicalBatches.map(b => b.name)).size;
    return { lowStockChemicals, outOfStockChemicals, totalUniqueChemicals };
  }, [chemicalBatches]);
  
  const labelGeneratorSummary = useMemo(() => {
    const totalHistoryEntries = labelHistoryEntries.length;
    const latestEntry = labelHistoryEntries[0];
    return { totalHistoryEntries, latestEntry };
  }, [labelHistoryEntries]);

  const stabilitySuiteSummary = useMemo(() => {
    const totalStudies = stabilityStudies.length;
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    let pendingPullsThisMonth = 0;
    stabilityStudies.forEach(study => {
      Object.entries(study.pullDates || {}).forEach(([interval, dateStr]) => {
        if (dateStr && typeof dateStr === 'string') {
          const [d, m, y] = dateStr.split('/').map(Number);
          if (m - 1 === currentMonth && y === currentYear && study.pulls?.[interval]?.status !== 'Completed') {
            pendingPullsThisMonth++;
          }
        }
      });
    });
    return { totalStudies, pendingPullsThisMonth };
  }, [stabilityStudies]);

  const DashboardCard: React.FC<{ title: string; icon: string; linkTab: TabId; children: React.ReactNode }> = ({ title, icon, linkTab, children }) => {
    return (
      <div className="bg-gradient-to-br from-blue-50 to-blue-200 rounded-xl shadow-lg p-6 border border-blue-300 hover:shadow-xl hover:scale-[1.01] transition-all duration-300 ease-in-out">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-extrabold text-blue-900 flex items-center gap-3"><i className={`${icon} text-blue-700 text-2xl`}></i> {title}</h3>
          <button onClick={() => setActiveTab && setActiveTab(linkTab)} className="btn-secondary text-blue-700 hover:bg-blue-300 hover:text-blue-900 text-sm px-4 py-2 flex items-center gap-1">View All <i className="fas fa-arrow-right ml-1"></i></button>
        </div>
        <div className="text-gray-800 text-base space-y-2 font-medium">{children}</div>
      </div>
    );
  };

  return (
    <div className="dashboard-overview space-y-8">
      <div className="text-center mb-6 py-3 bg-blue-600 text-white rounded-lg shadow-md"><h3 className="text-2xl font-bold">LIMS Activity Dashboard</h3></div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6">
        <DashboardCard title="Daily Activity" icon="fas fa-calendar-day" linkTab="daily-activity">
          <p className="flex justify-between items-center"><span>Pending Samples:</span><span className="font-extrabold text-lg px-3 py-1 rounded-full bg-blue-600 text-white shadow-sm">{dailyActivitySummary.pendingSamples}</span></p>
          <p className="flex justify-between items-center"><span>In Progress:</span><span className="font-extrabold text-lg px-3 py-1 rounded-full bg-yellow-500 text-gray-900 shadow-sm">{dailyActivitySummary.inProgressSamples}</span></p>
          {dailyActivitySummary.latestSample && <p className="text-sm text-gray-700 mt-2 border-t border-blue-200 pt-3"><span className="font-semibold">Latest Sample:</span> {dailyActivitySummary.latestSample.productName} ({dailyActivitySummary.latestSample.batchNumber})</p>}
        </DashboardCard>
        <DashboardCard title="Sterility Log" icon="fas fa-vial-virus" linkTab="sterility-log">
          <p className="flex justify-between items-center"><span>In Progress Tests:</span><span className="font-extrabold text-lg px-3 py-1 rounded-full bg-yellow-500 text-gray-900 shadow-sm">{sterilityLogSummary.inProgressTests}</span></p>
          {sterilityLogSummary.latestEntry && <p className="text-sm text-gray-700 mt-2 border-t border-blue-200 pt-3"><span className="font-semibold">Latest Entry:</span> {sterilityLogSummary.latestEntry.productName} ({sterilityLogSummary.latestEntry.batchNumber})</p>}
        </DashboardCard>
        <DashboardCard title="Chemical Ledger" icon="fas fa-book" linkTab="lab-ledger">
          <p className="flex justify-between items-center"><span>Low Stock Chemicals:</span><span className="font-extrabold text-lg px-3 py-1 rounded-full bg-orange-600 text-white shadow-sm">{chemicalLedgerSummary.lowStockChemicals}</span></p>
          <p className="flex justify-between items-center"><span>Out of Stock:</span><span className="font-extrabold text-lg px-3 py-1 rounded-full bg-red-600 text-white shadow-sm">{chemicalLedgerSummary.outOfStockChemicals}</span></p>
          <p className="text-sm text-gray-700 mt-2 border-t border-blue-200 pt-3"><span className="font-semibold">Total Unique Chemicals:</span> {chemicalLedgerSummary.totalUniqueChemicals}</p>
        </DashboardCard>
        <DashboardCard title="Label History" icon="fas fa-tags" linkTab="label-generator">
          <p className="flex justify-between items-center"><span>Saved Label Entries:</span><span className="font-extrabold text-lg px-3 py-1 rounded-full bg-gray-600 text-white shadow-sm">{labelGeneratorSummary.totalHistoryEntries}</span></p>
          {labelGeneratorSummary.latestEntry && <p className="text-sm text-gray-700 mt-2 border-t border-blue-200 pt-3"><span className="font-semibold">Latest Entry:</span> {labelGeneratorSummary.latestEntry.productName} ({labelGeneratorSummary.latestEntry.batchNumber})</p>}
        </DashboardCard>
        <DashboardCard title="Stability Suite" icon="fas fa-chart-line" linkTab="stability">
          <p className="flex justify-between items-center"><span>Active Studies:</span><span className="font-extrabold text-lg px-3 py-1 rounded-full bg-green-600 text-white shadow-sm">{stabilitySuiteSummary.totalStudies}</span></p>
          <p className="flex justify-between items-center"><span>Pending Pulls This Month:</span><span className="font-extrabold text-lg px-3 py-1 rounded-full bg-blue-600 text-white shadow-sm">{stabilitySuiteSummary.pendingPullsThisMonth}</span></p>
        </DashboardCard>
      </div>
    </div>
  );
};

export default DashboardOverview;