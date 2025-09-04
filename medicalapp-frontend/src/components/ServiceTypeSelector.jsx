import React, { useMemo, useState } from "react";
import { Combobox } from "@headlessui/react";
import { ShieldCheck } from "lucide-react";

export default function ServiceTypeSelector({
  serviceTypes,
  value,
  onChange,
  departmentList,
  selectedDepartment,
  setSelectedDepartment,
  error,
}) {
  const [query, setQuery] = useState("");
  const filteredServices = useMemo(() => {
    let filtered = serviceTypes;
    if (selectedDepartment) {
      filtered = filtered.filter(s => s.department_name === selectedDepartment);
    }
    if (query) {
      filtered = filtered.filter(s =>
        (s.name?.toLowerCase().includes(query.toLowerCase()) ||
          s.department_name?.toLowerCase().includes(query.toLowerCase()))
      );
    }
    return filtered;
  }, [query, serviceTypes, selectedDepartment]);

  return (
    <div>
      <label className="block text-base font-semibold text-gray-800 mb-2">Department</label>
      <select
        className="w-full p-3 mb-4 border border-green-200 rounded-xl"
        value={selectedDepartment}
        onChange={e => setSelectedDepartment(e.target.value)}
      >
        <option value="">All Departments</option>
        {departmentList.map(dep => (
          <option key={dep} value={dep}>{dep}</option>
        ))}
      </select>
      <label className="block text-base font-semibold text-gray-800 mb-2">Service Type</label>
      <Combobox value={value} onChange={onChange}>
        <div className="relative">
          <Combobox.Input
            className="w-full p-3 border border-green-200 rounded-xl focus:ring-2 focus:ring-green-400 shadow"
            placeholder="Search service by name or department"
            onChange={e => setQuery(e.target.value)}
            displayValue={id =>
              serviceTypes.find(s => String(s.id) === String(id)) ?
                serviceTypes.find(s => String(s.id) === String(id)).name : ""
            }
          />
          <Combobox.Options className="absolute w-full bg-white shadow rounded max-h-60 overflow-y-auto z-10">
            {filteredServices.length === 0 ? (
              <div className="px-4 py-2 text-gray-400">No services found.</div>
            ) : (
              filteredServices.map(service => (
                <Combobox.Option key={service.id} value={service.id} className="p-2 hover:bg-green-100 cursor-pointer flex items-center gap-4">
                  <ShieldCheck className="w-7 h-7 text-green-400 bg-green-100 rounded-full" />
                  <div>
                    <div>{service.name}<span className="ml-2 text-xs text-green-400">{service.department_name}</span></div>
                    <div className="text-xs text-gray-500">{service.duration_minutes} min</div>
                  </div>
                </Combobox.Option>
              ))
            )}
          </Combobox.Options>
        </div>
      </Combobox>
      {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
    </div>
  );
}
