import React, { useState, useMemo } from 'react'
import { Search, User } from 'lucide-react'
import { useGetDoctorsQuery } from '../../store/slices/doctorApi'
import { useGetServiceTypesQuery } from '../../store/slices/serviceTypesApi'

export default function DoctorStep({ serviceId, value, onSelect }) {
  const { data: doctors = [] } = useGetDoctorsQuery()
  const { data: serviceTypes = [] } = useGetServiceTypesQuery()
  const [term, setTerm] = useState('')

  const filtered = useMemo(() => {
    if (!serviceId) return []
    const svc = serviceTypes.find(s => s.id === serviceId)
    if (!svc) return []
    return doctors.filter(d => d.department === svc.department)
  }, [doctors, serviceTypes, serviceId])

  const results = useMemo(() => {
    if (!term.trim()) return filtered
    const q = term.toLowerCase()
    return filtered.filter(d =>
      `${d.first_name} ${d.last_name}`.toLowerCase().includes(q) ||
      d.specialization?.toLowerCase().includes(q)
    )
  }, [filtered, term])

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-3 text-gray-400" />
        <input
          type="text"
          className="pl-10 pr-3 py-2 border rounded w-full text-sm focus:ring-emerald-500 focus:border-emerald-500"
          placeholder="Search doctors…"
          value={term}
          onChange={e => setTerm(e.target.value)}
        />
      </div>
      <div className="space-y-3">
        {results.map(doc => {
          const isSelected = value === doc.id
          return (
            <div
              key={doc.id}
              onClick={() => onSelect(doc.id)}
              className={`flex items-center p-3 border rounded cursor-pointer transition
                ${isSelected
                  ? 'border-emerald-500 bg-emerald-50'
                  : 'border-gray-200 hover:shadow-md'}
              `}
            >
              <div className="w-8 h-8 bg-emerald-100 rounded flex items-center justify-center">
                <User className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="ml-3 flex-1">
                <p className="text-sm font-medium text-gray-900">
                  Dr. {doc.first_name} {doc.last_name}
                </p>
                <p className="text-xs text-gray-600">{doc.specialization}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
