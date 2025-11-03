import React, { useState } from 'react';
import { useFirebase } from '../../services/firebaseService';
import TabBar from './TabBar';
import DashboardOverview from '../DashboardOverview';
import DailyActivityReport from '../daily-activity/DailyActivityReport';
import SterilityLog from '../sterility-log/SterilityLog';
import LabChemicalLedger from '../lab-ledger/LabChemicalLedger';
import LabelGenerator from '../label-generator/LabelGenerator';
import StabilitySuite from '../stability-suite/StabilitySuite';
import { TabId } from '../../App';
import TeamManagementModal from '../auth/TeamManagementModal';
import LoadingSpinner from '../ui/LoadingSpinner'; // <-- IMPORT LOADING SPINNER

const MainLayout: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const { logOut, currentUser, userProfile, loading } = useFirebase(); // <-- GET THE 'loading' STATE

  // --- THIS IS THE NEW LOADING CHECK ---
  // If the main auth check is still loading OR if a user is logged in but we haven't fetched their profile yet
  if (loading || (currentUser && !userProfile)) {
    return React.createElement(
      'div', 
      { className: 'flex items-center justify-center min-h-screen' },
      React.createElement(LoadingSpinner, { message: "Loading User Profile..." })
    );
  }
  // --- END OF LOADING CHECK ---

  return React.createElement(
    'div',
    { className: 'min-h-screen bg-gray-100 p-4 sm:p-6 lg:p-8' },
    React.createElement(
      'div',
      { className: 'max-w-7xl mx-auto bg-white shadow-lg rounded-xl overflow-hidden' },
      React.createElement(
        'div',
        { className: 'flex justify-between items-center text-center py-4 bg-blue-600 text-white rounded-t-xl px-6' },
        React.createElement('div', { className: 'text-left' },
          React.createElement('h1', { className: 'text-2xl sm:text-3xl font-bold' }, 'LIMS'),
          React.createElement('h2', { className: 'text-lg sm:text-xl font-medium' }, userProfile?.companyName || 'Dashboard')
        ),
        React.createElement('div', { className: 'flex items-center gap-4' },
           React.createElement('span', { className: 'text-sm hidden sm:block' }, currentUser?.email),
           userProfile?.role === 'Owner' && React.createElement('button', {
             onClick: () => setIsTeamModalOpen(true),
             className: 'btn-secondary bg-blue-100 text-blue-800 hover:bg-blue-200 text-sm px-4 py-2 flex items-center gap-2'
           }, React.createElement('i', { className: 'fas fa-users' }), 'Manage Team'),
           React.createElement('button', {
             onClick: logOut,
             className: 'btn-danger text-sm px-4 py-2 flex items-center gap-2'
           }, React.createElement('i', { className: 'fas fa-sign-out-alt' }), 'Logout')
        )
      ),
      React.createElement(TabBar, { activeTab: activeTab, setActiveTab: setActiveTab }),
      React.createElement('main', { className: 'p-6 sm:p-8 lg:p-10' },
        activeTab === 'dashboard' && React.createElement(DashboardOverview, { setActiveTab: setActiveTab }),
        activeTab === 'daily-activity' && React.createElement(DailyActivityReport, null),
        activeTab === 'sterility-log' && React.createElement(SterilityLog, null),
        activeTab === 'lab-ledger' && React.createElement(LabChemicalLedger, null),
        activeTab === 'label-generator' && React.createElement(LabelGenerator, null),
        activeTab === 'stability' && React.createElement(StabilitySuite, null)
      )
    ),
    userProfile?.role === 'Owner' && React.createElement(TeamManagementModal, {
      isOpen: isTeamModalOpen,
      onClose: () => setIsTeamModalOpen(false)
    })
  );
};

export default MainLayout;