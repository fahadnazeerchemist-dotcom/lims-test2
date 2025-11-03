
import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { ChemicalBatch, ChemicalTransaction } from '../../types';

interface LabLedgerContextType {
  isAddReceiveModalOpen: boolean;
  openAddReceiveModal: () => void;
  closeAddReceiveModal: () => void;
  isTestUsageModalOpen: boolean;
  openTestUsageModal: (initialData?: { productName: string; batchNumber: string }) => void;
  closeTestUsageModal: () => void;
  isEditChemicalModalOpen: boolean;
  openEditChemicalModal: (batch: ChemicalBatch) => void;
  closeEditChemicalModal: () => void;
  isEditHistoryModalOpen: boolean;
  openEditHistoryModal: (transaction: ChemicalTransaction) => void;
  closeEditHistoryModal: () => void;
  initialTestUsageData: { productName: string; batchNumber: string } | null;
  selectedChemicalBatch: ChemicalBatch | null;
  selectedTransaction: ChemicalTransaction | null;
}

const LabLedgerContext = createContext<LabLedgerContextType | undefined>(undefined);

export const LabLedgerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isAddReceiveModalOpen, setIsAddReceiveModalOpen] = useState(false);
  const [isTestUsageModalOpen, setIsTestUsageModalOpen] = useState(false);
  const [isEditChemicalModalOpen, setIsEditChemicalModalOpen] = useState(false);
  const [isEditHistoryModalOpen, setIsEditHistoryModalOpen] = useState(false);
  const [initialTestUsageData, setInitialTestUsageData] = useState<{ productName: string; batchNumber: string } | null>(null);
  const [selectedChemicalBatch, setSelectedChemicalBatch] = useState<ChemicalBatch | null>(null);
  const [selectedTransaction, setSelectedTransaction] = useState<ChemicalTransaction | null>(null);

  const openAddReceiveModal = useCallback(() => setIsAddReceiveModalOpen(true), []);
  const closeAddReceiveModal = useCallback(() => setIsAddReceiveModalOpen(false), []);

  const openTestUsageModal = useCallback((data?: { productName: string; batchNumber: string }) => {
    setInitialTestUsageData(data || null);
    setIsTestUsageModalOpen(true);
  }, []);
  const closeTestUsageModal = useCallback(() => {
    setIsTestUsageModalOpen(false);
    setInitialTestUsageData(null);
  }, []);

  const openEditChemicalModal = useCallback((batch: ChemicalBatch) => {
    setSelectedChemicalBatch(batch);
    setIsEditChemicalModalOpen(true);
  }, []);
  const closeEditChemicalModal = useCallback(() => {
    setIsEditChemicalModalOpen(false);
    setSelectedChemicalBatch(null);
  }, []);

  const openEditHistoryModal = useCallback((transaction: ChemicalTransaction) => {
    setSelectedTransaction(transaction);
    setIsEditHistoryModalOpen(true);
  }, []);
  const closeEditHistoryModal = useCallback(() => {
    setIsEditHistoryModalOpen(false);
    setSelectedTransaction(null);
  }, []);

  const value = {
    isAddReceiveModalOpen,
    openAddReceiveModal,
    closeAddReceiveModal,
    isTestUsageModalOpen,
    openTestUsageModal,
    closeTestUsageModal,
    isEditChemicalModalOpen,
    openEditChemicalModal,
    closeEditChemicalModal,
    isEditHistoryModalOpen,
    openEditHistoryModal,
    closeEditHistoryModal,
    initialTestUsageData,
    selectedChemicalBatch,
    selectedTransaction,
  };

  return (
    <LabLedgerContext.Provider value={value}>
      {children}
    </LabLedgerContext.Provider>
  );
};

export const useLabLedgerContext = () => {
  const context = useContext(LabLedgerContext);
  if (context === undefined) {
    throw new Error('useLabLedgerContext must be used within a LabLedgerProvider');
  }
  return context;
};
