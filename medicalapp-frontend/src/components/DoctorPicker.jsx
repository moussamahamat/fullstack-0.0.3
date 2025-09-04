import { useState } from "react";
import { Combobox } from "@headlessui/react";
import { UserCircle, Search } from "lucide-react";

export function DoctorPicker({ doctors, value, onChange, loading, error }) {
  const [query, setQuery] = useState("");
  const filtered =
    query === ""
      ? doctors
      : doctors.filter((d) =>
          `${d.first_name} ${d.last_name} ${d.specialization}`.toLowerCase().includes(query.toLowerCase())
        );

  return (
    <div>
      <Combobox value={value} onChange={onChange}>
        <Combobox.Label className="block mb-1 font-medium">Doctor</Combobox.Label>
        <div className="relative">
          <Combobox.Input
            className="w-full border border-blue-200 rounded p-2 focus:ring-2 focus:ring-blue-400"
            displayValue={doctorId =>
              doctors.find(d => String(d.id) === String(doctorId))
                ? `${doctors.find(d => String(d.id) === String(doctorId)).first_name} ${doctors.find(d => String(d.id) === String(doctorId)).last_name}`
                : ""
            }
            onChange={e => setQuery(e.target.value)}
            placeholder="Search doctor by name or specialization"
          />
          <Search className="absolute right-2 top-2 w-4 h-4 text-gray-400 pointer-events-none" />
        </div>
        <Combobox.Options className="bg-white shadow rounded mt-1 max-h-60 overflow-auto z-10 absolute w-full">
          {loading ? (
            <div className="p-2 text-gray-500">Loading...</div>
          ) : error ? (
            <div className="p-2 text-red-500">Error loading doctors</div>
          ) : filtered.length === 0 ? (
            <div className="p-2 text-gray-500">No doctors found</div>
          ) : (
            filtered.map((doctor) => (
              <Combobox.Option
                key={doctor.id}
                value={doctor.id}
                className={({ active }) =>
                  `flex gap-2 items-center p-2 cursor-pointer ${active ? "bg-blue-50" : ""}`
                }
              >
                <UserCircle className="w-5 h-5 text-blue-400" />
                <span>{doctor.first_name} {doctor.last_name}</span>
                <span className="ml-auto text-xs text-gray-500">{doctor.specialization}</span>
              </Combobox.Option>
            ))
          )}
        </Combobox.Options>
      </Combobox>
    </div>
  );
}
