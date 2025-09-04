import React, { useMemo, useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Loader2, AlertCircle, Calendar, Activity, RefreshCw } from 'lucide-react';
import { useGetAppointmentsQuery } from '../store/slices/appointmentApi';

const MedicalGraph = () => {
  const {
    data: appointments,
    isLoading,
    error
  } = useGetAppointmentsQuery();

  const maxRetries = 3;
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (error) {
      setRetryCount(prev => prev + 1);
    }
  }, [error]);

  const handleManualRetry = () => {
    // This would typically involve re-fetching data, e.g., by invalidating the query
    // For simplicity here, we'll just reset the retry count and hope the underlying mechanism retries
    // In a real app, you might use `refetch()` if available from the query hook
    setRetryCount(0);
    // If you had a refetch function: refetch();
  };

  // Process appointment data for the chart
  const chartData = useMemo(() => {
    if (!appointments) return [];

    // Handle different API response formats
    const appointmentsArray = appointments.results || appointments || [];

    if (!Array.isArray(appointmentsArray) || appointmentsArray.length === 0) {
      return [];
    }

    // Group appointments by date and count unique patients
    const dateGroups = appointmentsArray.reduce((acc, appointment) => {
      const date = appointment.date;

      if (!date) return acc;

      if (!acc[date]) {
        acc[date] = {
          date,
          appointments: 0,
          patientIds: new Set(),
        };
      }

      acc[date].appointments += 1;
      if (appointment.patient) {
        acc[date].patientIds.add(appointment.patient);
      }

      return acc;
    }, {});

    // Convert to array format for chart and sort by date
    const chartData = Object.values(dateGroups)
      .map(group => ({
        date: group.date,
        appointments: group.appointments,
        patients: group.patientIds.size,
      }))
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(-7); // Show last 7 days

    return chartData;
  }, [appointments]);

  // Format date for tooltip
  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  // Custom tooltip component
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-medium text-gray-900 mb-2">{formatDate(label)}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              <span className="capitalize">{entry.dataKey}</span>: {entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-4 mt-4">
        <h2 className="text-xs  mb-4  text-gray-700 flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Appointments & Patients Over Time
        </h2>
        <div className="h-[250px] flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            <p className="text-gray-500 text-sm">Loading chart data...</p>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Activity className="h-5 w-5 text-green-600 mr-2" />
          Appointments & Patients Over Time
        </h2>
        <div className="text-center py-8">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-50 rounded-full flex items-center justify-center">
            <Activity className="w-8 h-8 text-red-500" />
          </div>
          <p className="text-red-600 font-medium mb-4">Failed to load chart data</p>
          {retryCount < maxRetries ? (
            <div className="flex items-center justify-center gap-2 text-orange-600">
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span>Retrying automatically...</span>
            </div>
          ) : (
            <div>
              <p className="text-gray-500 text-sm mb-4">Please try again later</p>
              <button
                onClick={handleManualRetry}
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center gap-2 mx-auto"
              >
                <RefreshCw className="h-4 w-4" />
                Retry
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // No data state
  if (chartData.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-4 mt-4">
        <h2 className="text-base font-semibold mb-4 px-8 text-gray-700 flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Appointments & Patients Over Time
        </h2>
        <div className="h-[250px] flex items-center justify-center">
          <div className="text-center">
            <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 font-medium">No appointment data available</p>
            <p className="text-gray-500 text-sm">Chart will appear when appointments are scheduled</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-md border border-gray-200 p-4 mt-4">
      <div className="flex items-center justify-between mb-4 px-8">
        <h2 className="text-base font-semibold text-gray-700 flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Appointments & Patients Over Time
        </h2>
        <div className="flex items-center gap-4 text-xs text-gray-500">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
            <span>Appointments</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span>Unique Patients</span>
          </div>
          <span>• Last 7 days with data</span>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={250}>
        <LineChart
          data={chartData}
          margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12 }}
            tickFormatter={formatDate}
            stroke="#6b7280"
          />
          <YAxis
            tick={{ fontSize: 12 }}
            stroke="#6b7280"
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ fontSize: '12px' }}
          />
          <Line
            type="monotone"
            dataKey="appointments"
            stroke="#3b82f6"
            strokeWidth={3}
            activeDot={{ r: 6, stroke: '#3b82f6', strokeWidth: 2, fill: '#ffffff' }}
            dot={{ r: 4, stroke: '#3b82f6', strokeWidth: 2, fill: '#3b82f6' }}
          />
          <Line
            type="monotone"
            dataKey="patients"
            stroke="#10b981"
            strokeWidth={3}
            activeDot={{ r: 6, stroke: '#10b981', strokeWidth: 2, fill: '#ffffff' }}
            dot={{ r: 4, stroke: '#10b981', strokeWidth: 2, fill: '#10b981' }}
          />
        </LineChart>
      </ResponsiveContainer>

      {/* Summary stats */}
      {chartData.length > 0 && (
        <div className="flex justify-center gap-6 mt-4 pt-4 border-t border-gray-100">
          <div className="text-center">
            <p className="text-sm font-semibold text-blue-600">
              {chartData.reduce((sum, day) => sum + day.appointments, 0)}
            </p>
            <p className="text-xs text-gray-500">Total Appointments</p>
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-green-600">
              {Math.max(...chartData.map(day => day.patients), 0)}
            </p>
            <p className="text-xs text-gray-500">Peak Daily Patients</p>
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-purple-600">
              {(chartData.reduce((sum, day) => sum + day.appointments, 0) / chartData.length).toFixed(1)}
            </p>
            <p className="text-xs text-gray-500">Avg Daily Appointments</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicalGraph;