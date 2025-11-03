import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Modal from '../ui/Modal';
import { useFirebase, fetchCollection, addDocument, updateDocument, deleteDocument } from '../../services/firebaseService';
import { StabilityStudy, TestProfileGroup, TestProfileSubTest } from '../../types';
import StabilityStudyModal from './StabilityStudyModal';
import TestResultsModal from './TestResultsModal';
import Dashboard from './Dashboard';
import MasterSchedule from './MasterSchedule';
import MonthlySchedule from './MonthlySchedule';
import ProductHistory from './ProductHistory';
import {
  DEFAULT_TEST_PROFILES,
  MASTER_SCHEDULE_INTERVALS,
  HISTORY_INTERVALS,
} from '../../constants';
import flatpickr from 'flatpickr';


type StabilityTab = 'dashboard' | 'master-schedule' | 'monthly-schedule' | 'history-trends';

const StabilitySuite: React.FC = () => {
  const { db } = useFirebase();
  const [activeTab, setActiveTab] = useState<StabilityTab>('dashboard');
  const [stabilityStudies, setStabilityStudies] = useState<StabilityStudy[]>([]);
  const [isStudyModalOpen, setIsStudyModalOpen] = useState(false);
  const [isTestResultsModalOpen, setIsTestResultsModalOpen] = useState(false);
  const [selectedStudy, setSelectedStudy] = useState<StabilityStudy | null>(null);
  const [selectedIntervalForResults, setSelectedIntervalForResults] = useState<string>('');
  const [currentMonthlyScheduleDate, setCurrentMonthlyScheduleDate] = useState<Date>(new Date());

  useEffect(() => {
    // Load from local storage initially
    const storedStudies = localStorage.getItem('stabilityStudies');
    if (storedStudies) {
      try {
        const parsedStudies: StabilityStudy[] = JSON.parse(storedStudies);
        // Ensure pullDates and results are objects, not arrays or undefined
        const sanitizedStudies = parsedStudies.map(study => ({
          ...study,
          pullDates: study.pullDates || {},
          pulls: study.pulls || {},
          results: study.results || {},
        }));
        setStabilityStudies(sanitizedStudies);
      } catch (error) {
        console.error("Failed to parse stability studies from localStorage.", error);
        setStabilityStudies([]);
      }
    }
    // No Firebase integration for stability studies as per original, using localStorage
  }, []);

  // Save to local storage whenever stabilityStudies changes
  useEffect(() => {
    localStorage.setItem('stabilityStudies', JSON.stringify(stabilityStudies));
  }, [stabilityStudies]);

  const handleSaveStudy = useCallback((newStudyData: Omit<StabilityStudy, 'id'>) => {
    const newStudy: StabilityStudy = {
      ...newStudyData,
      id: `study_${Date.now()}_${newStudyData.condition.includes('AT') ? 'at' : 'lt'}`,
    };
    setStabilityStudies(prev => [...prev, newStudy]);
    setIsStudyModalOpen(false);
    setSelectedStudy(null);
  }, []);

  const handleUpdateStudy = useCallback((updatedStudy: StabilityStudy) => {
    setStabilityStudies(prev => prev.map(s => (s.id === updatedStudy.id ? updatedStudy : s)));
    setIsStudyModalOpen(false);
    setSelectedStudy(null);
  }, []);

  const handleDeleteStudy = useCallback((id: string) => {
    if (window.confirm('Are you sure you want to delete this study and all its data?')) {
      setStabilityStudies(prev => prev.filter(s => s.id !== id));
    }
  }, []);

  const handlePerformTest = useCallback((study: StabilityStudy, interval: string) => {
    setSelectedStudy(study);
    setSelectedIntervalForResults(interval);
    setIsTestResultsModalOpen(true);
  }, []);

  const handleSaveTestResults = useCallback((studyId: string, interval: string, results: { name: string; result: string; }[], completionDate: string) => {
    setStabilityStudies(prevStudies => prevStudies.map(study => {
      if (study.id === studyId) {
        const updatedStudy = { ...study };
        // Ensure results and pulls are properly initialized as objects
        updatedStudy.results = updatedStudy.results || {};
        updatedStudy.pulls = updatedStudy.pulls || {};

        updatedStudy.results[interval] = { values: results, completionDate: completionDate };

        updatedStudy.pulls[interval] = updatedStudy.pulls[interval] || { status: 'Pending' };
        updatedStudy.pulls[interval].status = 'Completed';
        return updatedStudy;
      }
      return study;
    }));
    setIsTestResultsModalOpen(false);
    setSelectedStudy(null);
    setSelectedIntervalForResults('');
  }, []);

  const handleUpdateMonthlyPullStatus = useCallback((studyId: string, interval: string, status: 'Pending' | 'In-Progress' | 'Completed') => {
    setStabilityStudies(prevStudies => prevStudies.map(study => {
      if (study.id === studyId) {
        const updatedStudy = { ...study };
        updatedStudy.pulls = updatedStudy.pulls || {}; // Ensure pulls object exists
        updatedStudy.pulls[interval] = updatedStudy.pulls[interval] || { status: 'Pending' };
        updatedStudy.pulls[interval].status = status;
        return updatedStudy;
      }
      return study;
    }));
  }, []);

  const calculateMonthlyStats = useCallback((targetMonth: number, targetYear: number) => {
    let total = 0, tested = 0;
    stabilityStudies.forEach(study => {
      // Ensure pullDates is an object
      Object.entries(study.pullDates || {}).forEach(([interval, dateStr]) => {
        if (!dateStr || typeof dateStr !== 'string') return; // Ensure dateStr is a string
        const [d, m, y] = dateStr.split('/').map(Number);
        if (m - 1 === targetMonth && y === targetYear) {
          total++;
          if (study.pulls?.[interval]?.status === 'Completed') {
            tested++;
          }
        }
      });
    });
    return { total, tested, pending: total - tested };
  }, [stabilityStudies]);

  const printFullReport = useCallback(() => {
    document.body.classList.add('printing-stability-full');
    window.print();
  }, []);

  const printSingleView = useCallback((targetId: string) => {
    document.body.classList.add('printing-stability-single');
    document.querySelectorAll('.stability-tab-content').forEach(el => {
      if (el.id === targetId) {
        el.classList.add('active-print');
      } else {
        el.classList.remove('active-print');
      }
    });
    window.print();
  }, []);

  useEffect(() => {
    const cleanupPrintClasses = () => {
      document.body.classList.remove('printing-stability-full', 'printing-stability-single');
      document.querySelectorAll('.stability-tab-content').forEach(el => el.classList.remove('active-print'));
    };
    window.addEventListener('afterprint', cleanupPrintClasses);
    return () => window.removeEventListener('afterprint', cleanupPrintClasses);
  }, []);


  const studiesForHistory = useMemo(() => {
    // Ensure all necessary fields for history are present, even if empty
    return stabilityStudies.map(study => ({
      ...study,
      testProfile: study.testProfile || [],
      pulls: study.pulls || {},
      results: study.results || {},
    }));
  }, [stabilityStudies]);

  const sortedMonthlyPulls = useMemo(() => {
    const month = currentMonthlyScheduleDate.getMonth();
    const year = currentMonthlyScheduleDate.getFullYear();
    let monthlyPulls: { study: StabilityStudy; interval: string; dateStr: string }[] = [];
    stabilityStudies.forEach(study => {
      // Ensure pullDates is an object before iterating
      Object.entries(study.pullDates || {}).forEach(([interval, dateStr]) => {
        if (!dateStr || typeof dateStr !== 'string') return; // Ensure dateStr is a string
        const [d, m, y] = dateStr.split('/').map(Number);
        if (m - 1 === month && y === year) monthlyPulls.push({ study, interval, dateStr });
      });
    });
    monthlyPulls.sort((a, b) => {
      // Ensure date strings are valid before creating Date objects
      const dateA = a.dateStr ? new Date(a.dateStr.split('/').reverse().join('-')).getTime() : 0;
      const dateB = b.dateStr ? new Date(b.dateStr.split('/').reverse().join('-')).getTime() : 0;
      return dateA - dateB;
    });
    return monthlyPulls;
  }, [stabilityStudies, currentMonthlyScheduleDate]);


  return (
    <div className="stability-main-container">
      <div className="text-center mb-6 py-3 bg-blue-600 text-white rounded-lg shadow-md">
        <h3 className="text-2xl font-bold">Stability Suite</h3>
      </div>
      <button onClick={printFullReport} className="btn-primary bg-cyan-600 hover:bg-cyan-700 text-sm px-4 py-2.5 absolute top-0 right-6 z-10 no-print">
        <i className="fas fa-print mr-2"></i> Print Full Report
      </button>

      <div className="bg-white rounded-lg shadow-md mt-2">
        <div className="flex bg-gray-50 border-b border-gray-200 no-print flex-wrap justify-center sm:justify-start">
          <button
            className={`flex items-center gap-2 py-3 px-4 sm:px-6 text-sm sm:text-base font-medium border-b-4 transition-all duration-200 ${activeTab === 'dashboard' ? 'border-blue-600 text-blue-700 bg-white' : 'border-transparent text-gray-600 hover:text-blue-600 hover:border-blue-300'}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <i className="fas fa-tachometer-alt"></i> Dashboard
          </button>
          <button
            className={`flex items-center gap-2 py-3 px-4 sm:px-6 text-sm sm:text-base font-medium border-b-4 transition-all duration-200 ${activeTab === 'master-schedule' ? 'border-blue-600 text-blue-700 bg-white' : 'border-transparent text-gray-600 hover:text-blue-600 hover:border-blue-300'}`}
            onClick={() => setActiveTab('master-schedule')}
          >
            <i className="fas fa-calendar-alt"></i> Master Schedule
          </button>
          <button
            className={`flex items-center gap-2 py-3 px-4 sm:px-6 text-sm sm:text-base font-medium border-b-4 transition-all duration-200 ${activeTab === 'monthly-schedule' ? 'border-blue-600 text-blue-700 bg-white' : 'border-transparent text-gray-600 hover:text-blue-600 hover:border-blue-300'}`}
            onClick={() => setActiveTab('monthly-schedule')}
          >
            <i className="fas fa-calendar-day"></i> Monthly Schedule
          </button>
          <button
            className={`flex items-center gap-2 py-3 px-4 sm:px-6 text-sm sm:text-base font-medium border-b-4 transition-all duration-200 ${activeTab === 'history-trends' ? 'border-blue-600 text-blue-700 bg-white' : 'border-transparent text-gray-600 hover:text-blue-600 hover:border-blue-300'}`}
            onClick={() => setActiveTab('history-trends')}
          >
            <i className="fas fa-file-alt"></i> Product History
          </button>
        </div>

        <div className="p-6 sm:p-8 lg:p-10 stability-tab-content"> {/* Added stability-tab-content class */}
          {activeTab === 'dashboard' && (
            <Dashboard
              calculateMonthlyStats={calculateMonthlyStats}
            />
          )}

          {activeTab === 'master-schedule' && (
            <MasterSchedule
              stabilityStudies={stabilityStudies}
              onAddStudy={() => { setSelectedStudy(null); setIsStudyModalOpen(true); }}
              onDeleteStudy={handleDeleteStudy}
              printSingleView={printSingleView}
            />
          )}

          {activeTab === 'monthly-schedule' && (
            <MonthlySchedule
              monthlyPulls={sortedMonthlyPulls}
              currentDate={currentMonthlyScheduleDate}
              setCurrentDate={setCurrentMonthlyScheduleDate}
              onUpdatePullStatus={handleUpdateMonthlyPullStatus}
              onPerformTest={handlePerformTest}
              printSingleView={printSingleView}
            />
          )}

          {activeTab === 'history-trends' && (
            <ProductHistory
              stabilityStudies={studiesForHistory}
              printSingleView={printSingleView}
            />
          )}
        </div>
      </div>

      <StabilityStudyModal
        isOpen={isStudyModalOpen}
        onClose={() => setIsStudyModalOpen(false)}
        onSave={handleSaveStudy}
        initialData={selectedStudy}
      />

      {selectedStudy && selectedIntervalForResults && (
        <TestResultsModal
          isOpen={isTestResultsModalOpen}
          onClose={() => setIsTestResultsModalOpen(false)}
          study={selectedStudy}
          interval={selectedIntervalForResults}
          onSave={handleSaveTestResults}
        />
      )}
    </div>
  );
};

export default StabilitySuite;