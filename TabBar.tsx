import React from 'react';
import { TabId } from '../../App';

interface TabBarProps {
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
}

const TabBar: React.FC<TabBarProps> = ({ activeTab, setActiveTab }) => {
  const tabs: { id: TabId; label: string; icon: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: 'fas fa-chart-pie' }, // New Dashboard Tab
    { id: 'daily-activity', label: 'Daily Activity Report', icon: 'fas fa-calendar-day' },
    { id: 'sterility-log', label: 'Sterility Test Log', icon: 'fas fa-vial-virus' },
    { id: 'lab-ledger', label: 'Lab Chemical Ledger', icon: 'fas fa-book' },
    { id: 'label-generator', label: 'Label Generator', icon: 'fas fa-tags' },
    { id: 'stability', label: 'Stability Suite', icon: 'fas fa-chart-line' },
  ];

  return React.createElement(
    "div",
    {
      className:
        "flex bg-gray-50 border-b border-gray-200 no-print flex-wrap justify-center sm:justify-start",
    },
    tabs.map((tab) =>
      React.createElement(
        "button",
        {
          key: tab.id,
          className: `
            flex items-center gap-2 py-3 px-4 sm:px-6 
            text-sm sm:text-base font-medium 
            border-b-4 transition-all duration-300 ease-in-out
            ${
              activeTab === tab.id
                ? "border-blue-600 text-blue-700 bg-white shadow-inner-md"
                : "border-transparent text-gray-600 hover:text-blue-600 hover:border-blue-300"
            }
          `,
          onClick: () => setActiveTab(tab.id),
        },
        React.createElement("i", { className: tab.icon }),
        " ",
        tab.label
      )
    )
  );
};

export default TabBar;