import { useState } from "react";
import { Combobox } from "@headlessui/react";
import { ShieldCheck, Search } from "lucide-react";

export function ServicePicker({ services, value, onChange, loading, error }) {
  const [query, setQuery] = useState("");
  const filtered =
    query === ""
      ? services
      : services.filter((s) =>
          `${s.name} ${s.department_name}`.toLowerCase().includes(query.toLowerCase())
        );

  return (
    <div>
      <Combobox value={value} onChange={onChange}>
        <Combobox.Label className="block mb-1 font-medium">Service</Combobox.Label>
        <div className="relative">
          <Combobox.Input
            className="w-full border border-green-200 rounded p-2 focus:ring-2 focus:ring-green-400"
            displayValue={serviceId =>
              services.find(s => String(s.id) === String(serviceId))
                ? services.find(s => String(s.id) === String(serviceId)).name
                : ""
            }
            onChange={e => setQuery(e.target.value)}
            placeholder="Search service by name or department"
          />
          <Search className="absolute right-2 top-2 w-4 h-4 text-gray-400 pointer-events-none" />
        </div>
        <Combobox.Options className="bg-white shadow rounded mt-1 max-h-60 overflow-auto z-10 absolute w-full">
          {loading ? (
            <div className="p-2 text-gray-500">Loading...</div>
          ) : error ? (
            <div className="p-2 text-red-500">Error loading services</div>
          ) : filtered.length === 0 ? (
            <div className="p-2 text-gray-500">No services found</div>
          ) : (
            filtered.map((service) => (
              <Combobox.Option
                key={service.id}
                value={service.id}
                className={({ active }) =>
                  `flex gap-2 items-center p-2 cursor-pointer ${active ? "bg-green-50" : ""}`
                }
              >
                <ShieldCheck className="w-5 h-5 text-green-500" />
                <span>{service.name}</span>
                <span className="ml-auto text-xs text-gray-500">{service.department_name}</span>
              </Combobox.Option>
            ))
          )}
        </Combobox.Options>
      </Combobox>
    </div>
  );
}
