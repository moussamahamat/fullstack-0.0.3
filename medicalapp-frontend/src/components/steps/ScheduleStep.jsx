import React from 'react'
import { Calendar, Clock, AlertCircle } from 'lucide-react'
import { useGetDoctorAvailabilityQuery } from '../../store/slices/doctorApi'
import { skipToken } from '@reduxjs/toolkit/query'

export default function ScheduleStep({ doctorId, date, slot, onChange }) {
  const { data: availability = {}, isLoading } = useGetDoctorAvailabilityQuery(
    doctorId && date
      ? { doctorId, date }
      : skipToken
  )

  const handleDate = e => {
    onChange({ date: e.target.value, slot: null })
  }
  const pickSlot = s => onChange({ slot: s })

  return (
    <div className="space-y-4">
      <div className="bg-emerald-50 rounded-lg p-4">
        <label className="flex items-center text-sm font-medium text-gray-800 mb-2">
          <Calendar className="w-4 h-4 mr-1 text-emerald-600" />
          Select date
        </label>
        <input
          type="date"
          value={date}
          onChange={handleDate}
          className="w-full px-3 py-2 border rounded text-sm focus:ring-emerald-500 focus:border-emerald-500"
          min={new Date().toISOString().split('T')[0]}
        />
      </div>

      {date && (
        <div className="bg-white border rounded-lg p-4 space-y-4">
          <div className="flex items-center mb-3">
            <Clock className="w-4 h-4 mr-1 text-emerald-600" />
            <p className="text-sm font-medium text-gray-800">Available Slots</p>
          </div>

          {isLoading ? (
            <p className="text-gray-600 text-sm">Loading...</p>
          ) : (
            <>
              {/* Available Slots Grid */}
              <div className="grid grid-cols-4 gap-2">
                {(availability.available_slots || []).map(s => {
                  const isSelected = slot?.start_time === s.start_time
                  return (
                    <button
                      key={s.start_time}
                      type="button"
                      onClick={() => pickSlot(s)}
                      className={`p-2 text-xs border rounded transition
                        ${isSelected
                          ? 'bg-emerald-500 text-white border-emerald-500'
                          : 'bg-white text-gray-700 border-gray-200 hover:border-emerald-300 hover:bg-emerald-50'}
                      `}
                    >
                      {s.start_time}
                    </button>
                  )
                })}
              </div>

              {/* Booked / Unavailable Slots */}
              {availability.booked_appointments?.length > 0 && (
                <div className="pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-2 mb-3">
                    <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                    <h4 className="text-xs font-medium text-gray-700">Unavailable Times</h4>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {availability.booked_appointments.map((appt, idx) => (
                      <div
                        key={`booked-${idx}`}
                        className="p-2 text-xs text-center bg-red-50 text-red-600 border border-red-200 rounded cursor-not-allowed"
                      >
                        <div className="font-medium">{appt.start_time}</div>
                        <div className="text-[10px]">Booked</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
