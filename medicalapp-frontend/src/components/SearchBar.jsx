import React from "react";
import { MagnifyingGlassIcon } from "@heroicons/react/24/solid";
import { useGetDoctorMedicalRecordsQuery } from "../store/slices/medicalRecordApi";
import { useSearchAndFilter } from "../hooks/SearchAndFilter";

const SearchBar = ({
  isMobile = false,
  placeholder = "Search medical records...",
  customClass = "",
  doctorId,
}) => {
  const {
    data: medicalRecords,
    isLoading,
    error,
  } = useGetDoctorMedicalRecordsQuery(doctorId, { skip: !doctorId });

  const {
    searchTerm,
    setSearchTerm,
    filteredData,
  } = useSearchAndFilter(
    medicalRecords || [],
    ['patient_name', 'doctor_name', 'treatment', 'next_appointment', 'lab_result', 'diagnosis']
  );

  const handleSearch = (e) => {
    e.preventDefault();
    // You can add additional search handling logic here if needed
    // The filteredData is already being updated by useSearchAndFilter
  };

  return (
    <form onSubmit={handleSearch} className={`relative ${customClass}`}>
      <span className="absolute -translate-y-1/2 pointer-events-none left-4 top-1/2">
        <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
      </span>

      <input
        type="text"
        placeholder={placeholder}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className={`h-11 rounded-lg border border-gray-200 bg-white py-2.5 pl-12 pr-14 text-sm shadow-theme-xs focus:border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-200 ${
          isMobile ? "w-full" : "w-full xl:w-[430px]"
        }`}
      />

      <button
        type="submit"
        className="absolute right-2.5 top-1/2 inline-flex -translate-y-1/2 items-center gap-0.5 rounded-lg border border-gray-200 bg-gray-50 px-[7px] py-[4.5px] text-xs -tracking-[0.2px] text-gray-500"
      >
        <span> ⌘ </span>
        <span> K </span>
      </button>
    </form>
  );
};

export default SearchBar;
