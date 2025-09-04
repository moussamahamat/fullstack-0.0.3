import React, { useState, useEffect } from 'react';
import { Form, Button, Row, Col, TimePicker, Select, Card, Space, message, Spin } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { 
  useCreateWorkingHourMutation, 
  useUpdateWorkingHourMutation 
} from '../store/slices/workingHoursApi';

const { Option } = Select;

const daysOfWeek = [
  { value: 0, label: 'Lundi' },
  { value: 1, label: 'Mardi' },
  { value: 2, label: 'Mercredi' },
  { value: 3, label: 'Jeudi' },
  { value: 4, label: 'Vendredi' },
  { value: 5, label: 'Samedi' },
  { value: 6, label: 'Dimanche' },
];

const WorkingHoursForm = ({ initialValues = {}, onSuccess, onCancel, isEditing = false }) => {
  const [form] = Form.useForm();
  const [timeSlots, setTimeSlots] = useState(initialValues.time_slots || []);
  const [createWorkingHour, { isLoading: isCreating }] = useCreateWorkingHourMutation();
  const [updateWorkingHour, { isLoading: isUpdating }] = useUpdateWorkingHourMutation();
  
  const loading = isCreating || isUpdating;

  useEffect(() => {
    if (initialValues) {
      form.setFieldsValue({
        name: initialValues.name || '',
        is_active: initialValues.is_active ?? true,
      });
      if (initialValues.time_slots) {
        setTimeSlots(initialValues.time_slots);
      }
    }
  }, [initialValues, form]);

  const handleSubmit = async (values) => {
    try {
      // Format time slots to match the API expected format
      const items = timeSlots.map(slot => ({
        day_of_week: parseInt(slot.day_of_week, 10),
        start_time: formatTime(slot.start_time).format('HH:mm'),
        end_time: formatTime(slot.end_time).format('HH:mm'),
      }));

      // Get the current user's ID (assuming it's the doctor's ID)
      const doctorId = 1; // TODO: Replace with actual doctor ID from auth context

      const workingHoursData = {
        doctor: doctorId, // Required by the API
        items: items,     // Time slots should be in an 'items' array
        is_active: true,  // Set active by default
      };

      if (isEditing && initialValues.id) {
        await updateWorkingHour({ 
          id: initialValues.id, 
          ...workingHoursData 
        }).unwrap();
        message.success('Horaires mis à jour avec succès');
      } else {
        await createWorkingHour(workingHoursData).unwrap();
        message.success('Horaires créés avec succès');
      }
      
      if (onSuccess) onSuccess();
    } catch (error) {
      console.error('Error saving working hours:', error);
      const errorMessage = error.data?.message || 'Une erreur est survenue lors de l\'enregistrement des horaires';
      message.error(errorMessage);
    }
  };

  const addTimeSlot = () => {
    setTimeSlots([...timeSlots, { 
      day_of_week: 0, 
      start_time: '09:00', 
      end_time: '17:00' 
    }]);
  };

  const removeTimeSlot = (index) => {
    const newTimeSlots = [...timeSlots];
    newTimeSlots.splice(index, 1);
    setTimeSlots(newTimeSlots);
  };

  const updateTimeSlot = (index, field, value) => {
    const newTimeSlots = [...timeSlots];
    // Ensure day_of_week is a number
    if (field === 'day_of_week') {
      value = parseInt(value, 10);
    }
    newTimeSlots[index] = { ...newTimeSlots[index], [field]: value };
    setTimeSlots(newTimeSlots);
  };

  const formatTime = (time) => {
    if (!time) return dayjs('09:00', 'HH:mm');
    if (dayjs.isDayjs(time)) return time;
    // Handle both 'HH:mm' and 'HH:mm:ss' formats
    return dayjs(time, time.includes(':') ? 'HH:mm' : 'HH:mm:ss');
  };

  return (
    <Card title={isEditing ? 'Modifier les horaires' : 'Ajouter des horaires'}>
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{
          is_active: true,
        }}
      >
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="is_active" label="Actif" valuePropName="checked">
              <Select>
                <Option value={true}>Actif</Option>
                <Option value={false}>Inactif</Option>
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <div style={{ marginBottom: '16px' }}>
          <Button type="dashed" onClick={addTimeSlot} icon={<PlusOutlined />}>
            Ajouter un créneau horaire
          </Button>
        </div>

        {timeSlots.map((slot, index) => (
          <Card 
            key={index} 
            style={{ marginBottom: '16px' }}
            title={`Créneau horaire ${index + 1}`}
            extra={
              <Button 
                type="text" 
                danger 
                icon={<DeleteOutlined />} 
                onClick={() => removeTimeSlot(index)}
              />
            }
          >
            <Row gutter={16}>
              <Col span={8}>
                <Form.Item label="Jour de la semaine" required>
                  <Select
                    value={slot.day_of_week}
                    onChange={(value) => updateTimeSlot(index, 'day_of_week', value)}
                    style={{ width: '100%' }}
                  >
                    {daysOfWeek.map(day => (
                      <Option key={day.value} value={day.value}>
                        {day.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col span={7}>
                <Form.Item label="Heure de début" required>
                  <TimePicker
                    format="HH:mm"
                    minuteStep={15}
                    style={{ width: '100%' }}
                    value={formatTime(slot.start_time)}
                    onChange={(time) => updateTimeSlot(index, 'start_time', time)}
                  />
                </Form.Item>
              </Col>
              <Col span={7}>
                <Form.Item label="Heure de fin" required>
                  <TimePicker
                    format="HH:mm"
                    minuteStep={15}
                    style={{ width: '100%' }}
                    value={formatTime(slot.end_time)}
                    onChange={(time) => updateTimeSlot(index, 'end_time', time)}
                  />
                </Form.Item>
              </Col>
            </Row>
          </Card>
        ))}

        <Form.Item style={{ marginTop: '24px' }}>
          <Space>
            <Button type="primary" htmlType="submit" loading={loading}>
              {isEditing ? 'Mettre à jour' : 'Créer'}
            </Button>
            <Button onClick={onCancel}>
              Annuler
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Card>
  );
};

export default WorkingHoursForm;
