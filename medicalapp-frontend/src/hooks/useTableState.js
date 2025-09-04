
import { useState, useMemo, useCallback } from 'react';
import { TABLE_CONFIG } from '../constants';

export const useTableState = (data = [], initialItemsPerPage = TABLE_CONFIG.DEFAULT_ITEMS_PER_PAGE) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(initialItemsPerPage);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });

  // Filter data based on search term
  const filteredData = useMemo(() => {
    if (!searchTerm) return data;
    
    return data.filter(item => {
      const searchableValues = Object.values(item).join(' ').toLowerCase();
      return searchableValues.includes(searchTerm.toLowerCase());
    });
  }, [data, searchTerm]);

  // Sort filtered data
  const sortedData = useMemo(() => {
    if (!sortConfig.key) return filteredData;

    return [...filteredData].sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];

      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }, [filteredData, sortConfig]);

  // Paginate sorted data
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedData.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedData, currentPage, itemsPerPage]);

  // Calculate pagination info
  const totalPages = Math.ceil(sortedData.length / itemsPerPage);
  const totalItems = sortedData.length;

  // Handlers
  const handlePageChange = useCallback((page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  }, [totalPages]);

  const handleItemsPerPageChange = useCallback((newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  }, []);

  const handleSearchChange = useCallback((newSearchTerm) => {
    setSearchTerm(newSearchTerm);
    setCurrentPage(1);
  }, []);

  const handleSort = useCallback((key) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setSearchTerm('');
    setSortConfig({ key: null, direction: null });
    setCurrentPage(1);
  }, []);

  return {
    // Data
    paginatedData,
    totalItems,
    totalPages,
    
    // State
    currentPage,
    itemsPerPage,
    searchTerm,
    sortConfig,
    
    // Handlers
    handlePageChange,
    handleItemsPerPageChange,
    handleSearchChange,
    handleSort,
    resetFilters,
    
    // Setters for direct access
    setCurrentPage,
    setItemsPerPage,
    setSearchTerm,
    setSortConfig
  };
};
