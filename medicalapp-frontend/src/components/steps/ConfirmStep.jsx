import React from 'react'
import { User } from 'lucide-react'
import { useGetPatientsQuery } from '../../store/slices/patientApi'

export default function ConfirmStep({ form, onChange }) {
  const { data: patients = [] } = useGetPatientsQuery()
  const { serviceId, doctorId, date, slot, patientId, notes, wantReminder } = form

  return (
    <div className="space-y-4">
      <div className="bg-emerald-50 rounded-lg p-4">
        <label className="flex items-center text-sm font-medium text-gray-800 mb-2">
          <User className="w-4 h-4 mr-1 text-emerald-600" />
          Select patient
        </label>
        <div className="space-y-2">
          {patients.map(p => (
            <label
              key={p.id}
              className="flex items-center p-2 border rounded cursor-pointer"
            >
              <input
                type="radio"
                name="patient"
                value={p.id}
                checked={patientId === p.id}
                onChange={() => onChange({ patientId: p.id })}
                className="h-4 w-4 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="ml-2 text-sm">
                {p.first_name} {p.last_name}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="bg-white border rounded-lg p-4">
        <label className="flex items-center space-x-2 cursor-pointer">
          <input
            type="checkbox"
            checked={wantReminder}
            onChange={e => onChange({ wantReminder: e.target.checked })}
            className="h-4 w-4 text-emerald-600 focus:ring-emerald-500"
          />
          <span className="text-sm">Send me reminders</span>
        </label>
      </div>

      <div className="bg-emerald-50 border rounded-lg p-4">
        <h3 className="text-sm font-medium mb-2">Appointment Summary</h3>
        <div className="space-y-1 text-sm">
          <div>Service ID: {serviceId}</div>
          <div>Doctor ID: {doctorId}</div>
          <div>Date: {date}</div>
          <div>Time: {slot?.start_time}</div>
          {notes && <div>Notes: {notes}</div>}
        </div>
      </div>
    </div>
  )
}
