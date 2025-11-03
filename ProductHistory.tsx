import React, { useState, useCallback, useMemo } from 'react';
import { StabilityStudy } from '../../types';
import { HISTORY_INTERVALS } from '../../constants';

interface ProductHistoryProps {
  stabilityStudies: StabilityStudy[];
  printSingleView: (targetId: string) => void;
}

const ProductHistory: React.FC<ProductHistoryProps> = ({ stabilityStudies, printSingleView }) => {
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [selectedBatches, setSelectedBatches] = useState<string[]>([]);

  const uniqueProducts = useMemo(() => {
    return Array.from(new Set(stabilityStudies.map(s => s.productName))).sort();
  }, [stabilityStudies]);

  const batchesForSelectedProduct = useMemo(() => {
    if (!selectedProduct) return [];
    return Array.from(new Set(
      stabilityStudies
        .filter(s => s.productName === selectedProduct)
        .map(s => s.batchNumber)
    )).sort();
  }, [stabilityStudies, selectedProduct]);

  // Automatically select all batches when a product is chosen
  React.useEffect(() => {
    setSelectedBatches(batchesForSelectedProduct);
  }, [batchesForSelectedProduct]);

  const handleBatchSelectChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    // Explicitly cast e.target to HTMLSelectElement to access selectedOptions correctly
    const options = Array.from(e.target.selectedOptions).map(opt => opt.value);
    setSelectedBatches(options);
  }, []);

  const combinedResults = useMemo(() => {
    if (!selectedProduct || selectedBatches.length === 0) return null;

    const relevantStudies = stabilityStudies.filter(
      s => s.productName === selectedProduct && selectedBatches.includes(s.batchNumber)
    );

    if (relevantStudies.length === 0) return null;

    const initialTestProfile = relevantStudies[0].testProfile; // Assume consistent test profile within a product
    const resultsMap: { [batch: string]: { [testName: string]: { [interval: string]: { result: string; date: string | undefined } } } } = {};

    selectedBatches.forEach(batch => {
      resultsMap[batch] = {};
      initialTestProfile.forEach(group => {
        group.subTests.forEach(sub => {
          resultsMap[batch][sub.name] = {};
        });
      });
    });

    relevantStudies.forEach(study => {
      const batchNum = study.batchNumber;
      HISTORY_INTERVALS.forEach(interval => {
        const intervalData = study.results[interval];
        if (intervalData && intervalData.values && Array.isArray(intervalData.values)) {
          const completionDate = intervalData.completionDate;
          intervalData.values.forEach(result => {
            if (!resultsMap[batchNum][result.name]) {
              resultsMap[batchNum][result.name] = {};
            }
            resultsMap[batchNum][result.name][interval] = { result: result.result, date: completionDate };
          });
        }
      });
    });

    return { initialTestProfile, resultsMap };
  }, [stabilityStudies, selectedProduct, selectedBatches]);


  return (
    <div id="stability-history-trends-content" className="bg-white p-6 rounded-lg shadow-md">
      <div className="flex justify-between items-center mb-6 pt-4 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-gray-800 text-center flex-grow">Product History</h1>
        <div className="flex-grow text-right no-print">
          <button onClick={() => printSingleView('stability-history-trends-content')} className="btn-primary bg-cyan-600 hover:bg-cyan-700 text-sm px-4 py-2.5">
            <i className="fas fa-print mr-2"></i> Print This View
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 p-4 bg-blue-50 rounded-lg shadow-inner no-print">
        <div className="flex flex-col">
          <label htmlFor="history-product-select" className="block text-sm font-medium text-gray-700 mb-1">Select Product:</label>
          <select
            id="history-product-select"
            className="input-field"
            value={selectedProduct}
            onChange={(e) => {
              setSelectedProduct(e.target.value);
              setSelectedBatches([]); // Reset batches on product change
            }}
          >
            <option value="">-- Select Product --</option>
            {uniqueProducts.map(product => (
              <option key={product} value={product}>{product}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col">
          <label htmlFor="history-batch-select" className="block text-sm font-medium text-gray-700 mb-1">Select Batches (Ctrl+Click):</label>
          <select
            id="history-batch-select"
            multiple
            className="input-field h-32"
            value={selectedBatches}
            onChange={handleBatchSelectChange}
            disabled={!selectedProduct || batchesForSelectedProduct.length === 0}
          >
            {batchesForSelectedProduct.length === 0 ? (
              <option value="" disabled>No batches available</option>
            ) : (
              batchesForSelectedProduct.map(batch => (
                <option key={batch} value={batch}>{batch}</option>
              ))
            )}
          </select>
        </div>
      </div>

      <div id="history-content-area" className={`${combinedResults ? 'block' : 'hidden'} mt-8`}>
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Results Summary</h2>
        <div className="overflow-x-auto rounded-lg shadow-md border border-gray-200">
          <table id="history-results-table" className="min-w-full divide-y divide-gray-200 text-xs">
            <thead className="bg-gray-800">
              <tr>
                <th className="table-header text-left">Test Group</th>
                <th className="table-header text-left">Test Parameter</th>
                <th className="table-header">Batch No.</th>
                {HISTORY_INTERVALS.map(i => (
                  <th key={i} className="table-header">{i}</th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {combinedResults?.initialTestProfile.flatMap((group, groupIndex) =>
                group.subTests.flatMap((sub, subIndex) =>
                  selectedBatches.map((batch, batchIndex) => (
                    <tr key={`${group.name}-${sub.name}-${batch}`} className="hover:bg-gray-100">
                      {groupIndex === 0 && subIndex === 0 && batchIndex === 0 && (
                        <td rowSpan={combinedResults.initialTestProfile.reduce((acc, g) => acc + g.subTests.length * selectedBatches.length, 0)} className="table-cell align-top text-left font-semibold">
                          {group.name}
                        </td>
                      )}
                      {subIndex === 0 && batchIndex === 0 && (
                        <td rowSpan={group.subTests.length * selectedBatches.length} className="table-cell align-top text-left font-medium">
                          {sub.name}
                        </td>
                      )}
                      <td className="table-cell">{batch}</td>
                      {HISTORY_INTERVALS.map(interval => {
                        const data = combinedResults.resultsMap[batch]?.[sub.name]?.[interval];
                        const resultText = data?.result || '-';
                        const dateText = data?.date ? `<br/><small class="text-gray-500 text-[0.7rem] whitespace-nowrap">${data.date}</small>` : '';
                        return (
                          <td key={interval} className="table-cell" dangerouslySetInnerHTML={{ __html: `${resultText}${dateText}` }}></td>
                        );
                      })}
                    </tr>
                  ))
                )
              )}
              {!combinedResults && (
                <tr>
                  <td colSpan={3 + HISTORY_INTERVALS.length} className="table-cell text-center py-4 text-gray-500">
                    Select a product and batch(es) to view history.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ProductHistory;