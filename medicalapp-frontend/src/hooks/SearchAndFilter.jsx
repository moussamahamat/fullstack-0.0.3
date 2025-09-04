
import * as React from 'react';
import { useState, useMemo, useCallback } from 'react';
import { MagnifyingGlassIcon, XMarkIcon, FunnelIcon } from '@heroicons/react/24/outline';

// Helper function to format names consistently
const formatName = (firstName, lastName) => {
  return [firstName, lastName]
    .filter((name) => name && typeof name === "string")
    .map((name) => name.toLowerCase().replace(/(^|\s)\w/g, (char) => char.toUpperCase()))
    .join(" ") || "N/A";
};

// Enhanced Search and Filter Hook with multiple combinations
export const useSearchAndFilter = (data = [], searchFields = [], customSearch) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState({});
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  // Ensure data and searchFields are arrays
  const safeData = Array.isArray(data) ? data : [];
  const safeSearchFields = Array.isArray(searchFields) ? searchFields : [];

  const filteredData = useMemo(() => {
    if (!safeData || safeData.length === 0) return [];

    let filtered = [...safeData];

    // Apply search term
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase().trim();
      filtered = filtered.filter((item) => {
        if (customSearch) {
          return customSearch(item, searchLower);
        }

        return safeSearchFields.some((field) => {
          if (field === "doctors") {
            return item[field]?.some((doctor) =>
              formatName(doctor.first_name, doctor.last_name).toLowerCase().includes(searchLower) ||
              doctor.specialization?.toLowerCase().includes(searchLower)
            );
          }
          if (field === "patient_name" || field === "doctor_name") {
            const value = item[field];
            return value && value.toString().toLowerCase().includes(searchLower);
          }
          const value = item[field];
          return value && value.toString().toLowerCase().includes(searchLower);
        });
      });
    }

    // Apply filters
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== "all" && value !== '') {
        filtered = filtered.filter((item) => {
          if (key === "user_name" || key === "patient_name" || key === "doctor_name") {
            const itemValue = item[key];
            return itemValue && itemValue.toLowerCase().includes(value.toLowerCase());
          }
          if (key === "status") {
            const statusDisplay = item.status_display;
            const status = item.status;
            const valueLower = value.toLowerCase();
            
            // Safe toLowerCase() calls with proper type checks
            const statusDisplayMatch = statusDisplay && typeof statusDisplay === 'string' 
              ? statusDisplay.toLowerCase() === valueLower 
              : false;
            const statusMatch = status && typeof status === 'string' 
              ? status.toLowerCase() === valueLower 
              : false;
              
            return statusDisplayMatch || statusMatch;
          }
          if (key === "department") {
            return item.department_name?.toLowerCase().includes(value.toLowerCase()) ||
                   item.department?.toLowerCase().includes(value.toLowerCase());
          }
          if (key === "service_type") {
            return item.service_type_name?.toLowerCase().includes(value.toLowerCase()) ||
                   item.service_type?.toLowerCase().includes(value.toLowerCase());
          }
          if (key === "doctors" && Array.isArray(item.doctors)) {
            return item.doctors.some((doctor) =>
              formatName(doctor.first_name, doctor.last_name).toLowerCase().includes(value.toLowerCase())
            );
          }
          
          const itemValue = item[key];
          if (Array.isArray(itemValue)) {
            return itemValue.some(subItem => 
              subItem && subItem.toString().toLowerCase().includes(value.toLowerCase())
            );
          }
          return itemValue && itemValue.toString().toLowerCase().includes(value.toLowerCase());
        });
      }
    });

    // Apply date range filter
    if (dateRange.start || dateRange.end) {
      filtered = filtered.filter((item) => {
        const itemDate = item.date || item.created_at || item.appointment_date;
        if (!itemDate) return true;
        
        const dateToCheck = new Date(itemDate);
        const startDate = dateRange.start ? new Date(dateRange.start) : null;
        const endDate = dateRange.end ? new Date(dateRange.end) : null;
        
        if (startDate && dateToCheck < startDate) return false;
        if (endDate && dateToCheck > endDate) return false;
        return true;
      });
    }

    // Apply sorting
    if (sortConfig.key) {
      filtered.sort((a, b) => {
        let aValue = a[sortConfig.key];
        let bValue = b[sortConfig.key];
        
        // Handle name formatting for sorting
        if (sortConfig.key === "patient_name" || sortConfig.key === "doctor_name") {
          aValue = aValue || '';
          bValue = bValue || '';
        }
        
        // Handle date sorting
        if (sortConfig.key === "date" || sortConfig.key === "created_at") {
          aValue = new Date(aValue || 0);
          bValue = new Date(bValue || 0);
        }
        
        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }

    return filtered;
  }, [safeData, searchTerm, filters, dateRange, sortConfig, safeSearchFields, customSearch]);

  const updateFilter = useCallback((key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  }, []);

  const updateDateRange = useCallback((start, end) => {
    setDateRange({ start, end });
  }, []);

  const updateSort = useCallback((key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  }, []);

  const clearFilters = useCallback(() => {
    setSearchTerm("");
    setFilters({});
    setDateRange({ start: '', end: '' });
    setSortConfig({ key: null, direction: 'asc' });
  }, []);

  const getUniqueValues = useCallback((field) => {
    if (!safeData || safeData.length === 0) return [];

    if (field === "doctor_name" || field === "patient_name") {
      const values = safeData
        .map((item) => {
          if (field === "doctor_name" && Array.isArray(item.doctors)) {
            return item.doctors.map(doctor => formatName(doctor.first_name, doctor.last_name));
          }
          return item[field];
        })
        .flat()
        .filter((value) => value && value.toString().trim())
        .map((value) => value.toString().trim());
      return [...new Set(values)].sort();
    }

    if (field === "status") {
      const values = safeData
        .map((item) => item.status_display || item.status)
        .filter((value) => value !== null && value !== undefined)
        .map((value) => {
          try {
            return String(value).trim();
          } catch (e) {
            return '';
          }
        })
        .filter((value) => value);
      return [...new Set(values)].sort();
    }

    const values = safeData
      .map((item) => item[field])
      .filter((value) => value && value.toString().trim())
      .map((value) => value.toString().trim());
    return [...new Set(values)].sort();
  }, [safeData]);

  const getFilterCombinations = useCallback(() => {
    const activeFilters = Object.entries(filters).filter(([key, value]) => 
      value && value !== "all" && value !== ''
    );
    
    const hasDateFilter = dateRange.start || dateRange.end;
    const hasSearch = searchTerm.trim();
    
    return {
      activeFilters,
      hasDateFilter,
      hasSearch,
      totalActive: activeFilters.length + (hasDateFilter ? 1 : 0) + (hasSearch ? 1 : 0)
    };
  }, [filters, dateRange, searchTerm]);

  return {
    searchTerm,
    setSearchTerm,
    filters,
    updateFilter,
    dateRange,
    updateDateRange,
    sortConfig,
    updateSort,
    clearFilters,
    filteredData,
    getUniqueValues,
    getFilterCombinations,
    totalResults: filteredData.length,
    originalResults: safeData.length,
  };
};

// Enhanced Search and Filter Component with multiple combinations
function SearchAndFilter({
  searchTerm,
  setSearchTerm,
  filters = {},
  updateFilter,
  dateRange = { start: '', end: '' },
  updateDateRange,
  sortConfig = { key: null, direction: 'asc' },
  updateSort,
  clearFilters,
  getUniqueValues = () => [],
  getFilterCombinations = () => ({ totalActive: 0 }),
  searchPlaceholder = 'Search...',
  filterConfigs = [],
  enableDateFilter = false,
  enableSorting = false,
  sortOptions = [],
  totalResults = 0,
  originalResults = 0,
}) {
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);
  const filterCombinations = getFilterCombinations();

  // Safely get unique values
  const safeGetUniqueValues = useCallback(
    (field) => {
      try {
        return Array.isArray(getUniqueValues(field)) ? getUniqueValues(field) : [];
      } catch (error) {
        console.error('Error getting unique values:', error);
        return [];
      }
    },
    [getUniqueValues]
  );

  return (
    <div className="mb-6 space-y-4" data-testid="enhanced-search-and-filter">
      {/* Search Bar and Filter Toggle */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={searchPlaceholder}
            className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm shadow-sm"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm("")}
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
            >
              <XMarkIcon className="h-5 w-5 text-gray-400 hover:text-gray-600" />
            </button>
          )}
        </div>

        {/* Filter Toggle Button */}
        <button
          onClick={() => setIsFilterExpanded(!isFilterExpanded)}
          className={`flex items-center gap-2 px-4 py-3 border rounded-lg text-sm font-medium transition-colors ${
            filterCombinations.totalActive > 0
              ? 'border-blue-500 bg-blue-50 text-blue-700'
              : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          <FunnelIcon className="h-4 w-4" />
          <span>Filters</span>
          {filterCombinations.totalActive > 0 && (
            <span className="bg-blue-500 text-white text-xs rounded-full px-2 py-1 min-w-[20px] h-5 flex items-center justify-center">
              {filterCombinations.totalActive}
            </span>
          )}
        </button>
      </div>

      {/* Results Summary */}
      {(searchTerm || filterCombinations.totalActive > 0) && (
        <div className="text-sm text-gray-600">
          Showing {totalResults} of {originalResults} results
          {filterCombinations.totalActive > 0 && (
            <span className="ml-2">
              ({filterCombinations.totalActive} filter{filterCombinations.totalActive !== 1 ? 's' : ''} active)
            </span>
          )}
        </div>
      )}

      {/* Expanded Filters */}
      {isFilterExpanded && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-4">
          {/* Date Range Filter */}
          {enableDateFilter && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">From Date</label>
                <input
                  type="date"
                  value={dateRange.start}
                  onChange={(e) => updateDateRange(e.target.value, dateRange.end)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">To Date</label>
                <input
                  type="date"
                  value={dateRange.end}
                  onChange={(e) => updateDateRange(dateRange.start, e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
          )}

          {/* Filter Dropdowns */}
          {filterConfigs.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {filterConfigs.map(({ key, label, field }) => {
                const options = safeGetUniqueValues(field || key);
                return (
                  <div key={key}>
                    <label className="block text-xs font-medium text-gray-700 mb-1">{label}</label>
                    <select
                      value={filters[key] || "all"}
                      onChange={(e) => updateFilter(key, e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="all">All {label}</option>
                      {Array.isArray(options) && options.map((option) => {
                        const optionStr = String(option || '');
                        return (
                          <option key={optionStr} value={optionStr}>
                            {optionStr}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                );
              })}
            </div>
          )}

          {/* Sorting Options */}
          {enableSorting && sortOptions.length > 0 && (
            <div className="flex flex-wrap gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Sort By</label>
                <select
                  value={sortConfig.key || ''}
                  onChange={(e) => e.target.value && updateSort(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">No Sorting</option>
                  {sortOptions.map(({ key, label }) => (
                    <option key={key} value={key}>
                      {label} {sortConfig.key === key ? (sortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Active Filter Tags */}
          {filterCombinations.totalActive > 0 && (
            <div className="flex flex-wrap gap-2">
              {filterCombinations.hasSearch && (
                <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                  Search: "{searchTerm}"
                  <button onClick={() => setSearchTerm("")} className="text-blue-600 hover:text-blue-800">
                    <XMarkIcon className="h-3 w-3" />
                  </button>
                </span>
              )}
              {filterCombinations.activeFilters.map(([key, value]) => (
                <span key={key} className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                  {key}: {value}
                  <button onClick={() => updateFilter(key, "")} className="text-green-600 hover:text-green-800">
                    <XMarkIcon className="h-3 w-3" />
                  </button>
                </span>
              ))}
              {filterCombinations.hasDateFilter && (
                <span className="inline-flex items-center gap-1 px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded-full">
                  Date: {dateRange.start} - {dateRange.end}
                  <button onClick={() => updateDateRange('', '')} className="text-purple-600 hover:text-purple-800">
                    <XMarkIcon className="h-3 w-3" />
                  </button>
                </span>
              )}
            </div>
          )}

          {/* Clear All Filters */}
          {filterCombinations.totalActive > 0 && (
            <div className="flex justify-end">
              <button
                onClick={clearFilters}
                className="px-4 py-2 text-sm text-red-600 hover:text-red-800 hover:bg-red-50 rounded-md transition-colors"
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default SearchAndFilter;
