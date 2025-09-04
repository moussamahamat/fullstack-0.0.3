import React, { useState, useMemo } from 'react'
import { Search } from 'lucide-react'
import { useGetServiceTypesQuery } from '../../store/slices/serviceTypesApi'

export default function ServiceStep({ value, onSelect }) {
  const { data: services = [] } = useGetServiceTypesQuery()
  const [term, setTerm] = useState('')

  const results = useMemo(() => {
    if (!term) return services
    const q = term.toLowerCase()
    return services.filter((s) => {
      return (
        s.name.toLowerCase().includes(q) ||
        s.description?.toLowerCase().includes(q) ||
        s.department_name?.toLowerCase().includes(q)
      )
    })
  }, [services, term])

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-3 text-gray-400" />
        <input
          className="pl-10 pr-3 py-2 border rounded w-full text-sm focus:ring-emerald-500 focus:border-emerald-500"
          placeholder="Search services…"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {results.map((s) => (
          <div
            key={s.id}
            onClick={() => onSelect(s.id)}
            className={`p-4 border rounded cursor-pointer transition ${
              value === s.id
                ? 'border-emerald-500 bg-emerald-50'
                : 'hover:shadow-md'
            }`}
          >
            <h4 className="font-medium text-gray-900">{s.name}</h4>
            <p className="text-xs text-gray-600">
              {s.department_name}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
