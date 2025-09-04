import { configureStore } from "@reduxjs/toolkit";
import uiReducer from "./slices/uiSlice";
import authReducer from "./slices/authSlice";
import { authApi } from "./slices/authApi";
import { hospitalApi } from "./slices/hospitalApi";
import { departmentApi } from "./slices/departmentApi";
import { userApi } from "./slices/userApi";
import { prescriptionApi } from "./slices/prescriptionApi";
import { labResultsApi } from "./slices/labResultsApi";
import { medicalRecordApi } from "./slices/medicalRecordApi";
import { insurancePolicyApi } from "./slices/insurancePolicyApi";
import { billingApi } from "./slices/billingApi";
import { paymentApi } from "./slices/paymentApi";
import { doctorApi } from "./slices/doctorApi";
import { patientApi } from "./slices/patientApi";
import { appointmentApi } from "./slices/appointmentApi";
import { appointmentRequestApi } from "./slices/appointmentRequestApi";
import { configApi } from "./slices/configApi";
import { workingHoursApi } from "./slices/workingHoursApi";
import { dayOffApi } from "./slices/dayOffApi";
import { serviceTypesApi } from "./slices/serviceTypesApi";
import { appointmentStatusApi } from "./slices/appointmentStatusApi";
import { billingItemApi } from "./slices/billingItemApi";
import { breakTimeApi } from "./slices/breakTimeApi";
import { vitalSignsApi } from "./slices/vitalSignsApi";
import { allergiesApi } from "./slices/allergiesApi";
import { surgeriesApi } from "./slices/surgeriesApi";
import { chronicConditionApi } from "./slices/chronicConditionApi";
import { familyHistoriesApi } from "./slices/familyHistoriesApi";

const store = configureStore({
  reducer: {
    ui: uiReducer,
    auth: authReducer,
    [authApi.reducerPath]: authApi.reducer,
    [hospitalApi.reducerPath]: hospitalApi.reducer,
    [departmentApi.reducerPath]: departmentApi.reducer,
    [userApi.reducerPath]: userApi.reducer,
    [prescriptionApi.reducerPath]: prescriptionApi.reducer,
    [labResultsApi.reducerPath]: labResultsApi.reducer,
    [medicalRecordApi.reducerPath]: medicalRecordApi.reducer,
    [insurancePolicyApi.reducerPath]: insurancePolicyApi.reducer,
    [billingApi.reducerPath]: billingApi.reducer,
    [billingItemApi.reducerPath]: billingItemApi.reducer,
    [paymentApi.reducerPath]: paymentApi.reducer,
    [doctorApi.reducerPath]: doctorApi.reducer,
    [patientApi.reducerPath]: patientApi.reducer,
    [appointmentApi.reducerPath]: appointmentApi.reducer,
    [appointmentRequestApi.reducerPath]: appointmentRequestApi.reducer,
    [configApi.reducerPath]: configApi.reducer,
    [workingHoursApi.reducerPath]: workingHoursApi.reducer,
    [dayOffApi.reducerPath]: dayOffApi.reducer,
    [serviceTypesApi.reducerPath]: serviceTypesApi.reducer,
    [appointmentStatusApi.reducerPath]: appointmentStatusApi.reducer,
    [breakTimeApi.reducerPath]: breakTimeApi.reducer,
    [vitalSignsApi.reducerPath]: vitalSignsApi.reducer,
    [allergiesApi.reducerPath]: allergiesApi.reducer,
    [surgeriesApi.reducerPath]: surgeriesApi.reducer,
    [chronicConditionApi.reducerPath]: chronicConditionApi.reducer,
    [familyHistoriesApi.reducerPath]: familyHistoriesApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware()
      .concat(authApi.middleware)
      .concat(hospitalApi.middleware)
      .concat(departmentApi.middleware)
      .concat(userApi.middleware)
      .concat(prescriptionApi.middleware)
      .concat(labResultsApi.middleware)
      .concat(medicalRecordApi.middleware)
      .concat(insurancePolicyApi.middleware)
      .concat(billingApi.middleware)
      .concat(billingItemApi.middleware)
      .concat(paymentApi.middleware)
      .concat(doctorApi.middleware)
      .concat(patientApi.middleware)
      .concat(appointmentApi.middleware)
      .concat(appointmentRequestApi.middleware)
      .concat(configApi.middleware)
      .concat(workingHoursApi.middleware)
      .concat(dayOffApi.middleware)
      .concat(serviceTypesApi.middleware)
      .concat(appointmentStatusApi.middleware)
      .concat(breakTimeApi.middleware)
      .concat(vitalSignsApi.middleware)
      .concat(allergiesApi.middleware)
      .concat(surgeriesApi.middleware)
      .concat(chronicConditionApi.middleware)
      .concat(familyHistoriesApi.middleware),
});

export default store;
