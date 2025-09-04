import React, { useEffect, useMemo, useState } from 'react';
import { X, Calendar, Clock, Loader2, AlertCircle } from 'lucide-react';
import { useGetDoctorAvailabilityQuery } from '../store/slices/doctorApi';

const getTodayLocal = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatTime = (time) => {
  if (!time) return '';
  const [h, m] = String(time).split(':');
  const d = new Date();
  d.setHours(parseInt(h, 10), parseInt(m, 10));
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
};

const AvailabilityModal = ({
  open,
  onClose,
  doctorId,
  serviceId,
  initialDate,
  onSelect,
}) => {
  const [date, setDate] = useState(initialDate || getTodayLocal());

  useEffect(() => {
    if (initialDate) setDate(initialDate);
  }, [initialDate]);

  // Auto-refetch when modal opens to ensure fresh availability data
  useEffect(() => {
    if (open && shouldFetch) {
      refetch();
    }
  }, [open, shouldFetch, refetch]);

  // Auto-refetch when date changes
  useEffect(() => {
    if (open && shouldFetch) {
      // Small delay to ensure UI updates smoothly
      const timer = setTimeout(() => refetch(), 100);
      return () => clearTimeout(timer);
    }
  }, [date, open, shouldFetch, refetch]);

  const shouldFetch = open && doctorId && date;
  const { data, isFetching, error, refetch } = useGetDoctorAvailabilityQuery(
    shouldFetch ? { doctorId, date, serviceId } : { skip: true },
    { 
      skip: !shouldFetch,
      // Force refetch when modal opens to ensure fresh data
      refetchOnMountOrArgChange: true,
      // Refetch when focus returns to ensure real-time updates
      refetchOnFocus: true,
      // Keep data fresh by polling if needed
      pollingInterval: open ? 30000 : 0, // Poll every 30 seconds when modal is open
    }
  );

  const slots = useMemo(() => Array.isArray(data?.available_slots) ? data.available_slots : [], [data]);
  const booked = useMemo(() => Array.isArray(data?.booked_appointments) ? data.booked_appointments : [], [data]);
  const breakTimes = useMemo(() => Array.isArray(data?.break_times) ? data.break_times : [], [data]);
  const workingHours = data?.working_hours || null;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-green-600" />
            <h3 className="text-lg font-semibold text-gray-900">Doctor Availability</h3>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100" aria-label="Close">
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        <div className="px-6 py-4 space-y-4">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-gray-700">Select date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm"
            />
            <button
              onClick={() => refetch()}
              className="ml-auto px-3 py-2 text-sm rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
              disabled={isFetching}
            >
              {isFetching ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>

          {isFetching && (
            <div className="flex items-center gap-2 text-gray-600"><Loader2 className="w-4 h-4 animate-spin" /> Loading availability...</div>
          )}
          {error && (
            <div className="flex items-center gap-2 text-red-700 bg-red-50 border border-red-200 p-3 rounded-lg">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm">Failed to load availability.</span>
            </div>
          )}

          {!isFetching && !error && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="text-xs text-gray-500">Working hours</div>
                  <div className="text-sm font-medium text-gray-900">
                    {workingHours ? `${formatTime(workingHours.start_time)} – ${formatTime(workingHours.end_time)}` : '—'}
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="text-xs text-gray-500">Breaks</div>
                  <div className="text-sm text-gray-900">
                    {breakTimes.length === 0 ? '—' : breakTimes.map((b, i) => (
                      <span key={i} className="inline-block mr-2">{formatTime(b.start_time)}–{formatTime(b.end_time)}</span>
                    ))}
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="text-xs text-gray-500">Status</div>
                  <div className="text-sm font-medium {data?.day_off ? 'text-red-700' : 'text-green-700'}">
                    {data?.day_off ? 'Day off' : (slots.length ? 'Available' : 'No slots')}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-green-600" />
                  <h4 className="text-sm font-medium text-gray-900">Available slots</h4>
                </div>
                {slots.length === 0 ? (
                  <div className="text-sm text-gray-600">No available slots for this date.</div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {slots.map((slot, idx) => (
                      <button
                        key={idx}
                        className="px-3 py-2 text-sm rounded-lg border border-green-200 bg-green-50 text-green-800 hover:bg-green-100"
                        onClick={() => {
                          onSelect?.({ date, start_time: slot.start_time, end_time: slot.end_time, doctorId });
                          onClose?.();
                        }}
                      >
                        {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {booked.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-red-600" />
                    <h4 className="text-sm font-medium text-gray-900">Booked times</h4>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {booked.map((b, i) => (
                      <div key={i} className="px-3 py-2 text-sm rounded-lg border border-red-200 bg-red-50 text-red-700">
                        {formatTime(b.start_time)} – {formatTime(b.end_time)}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t flex items-center justify-end">
          <button className="px-4 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-100" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
};

export default AvailabilityModal;
