import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useGetServicesQuery } from '../store/slices/appointmentApi';
import {
  setSelectedService,
  clearSlots,
  selectSelectedService // ✅ This was missing
} from '../store/slices/appointmentSlice';


const ServiceSelection = () => {
  const { data: services = [], isLoading, error } = useGetServicesQuery();
  const selectedService = useSelector(selectSelectedService);
  const dispatch = useDispatch();

  const handleServiceSelect = (service) => {
    dispatch(clearSlots());
    dispatch(setSelectedService(service));
  };

  useEffect(() => {
    return () => {
      dispatch(clearSlots());
    };
  }, [dispatch]);

  if (isLoading) return <div className="loading">Loading services...</div>;
  if (error) return <div className="error">Error loading services: {error.message}</div>;

  return (
    <div className="service-selection">
      <h3>Select a Service</h3>
      <div className="service-list">
        {services.map((service) => (
          <div
            key={service.id}
            className={`service-card ${selectedService?.id === service.id ? 'selected' : ''}`}
            onClick={() => handleServiceSelect(service)}
          >
            <h4>{service.name}</h4>
            <p>Duration: {service.duration_minutes} minutes</p>
            <p>Department: {service.department_name}</p>
            <p>Price: ${service.base_price}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ServiceSelection;
