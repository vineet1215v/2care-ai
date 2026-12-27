/**
 * Role-based Dashboard Switcher
 * Automatically renders DoctorDashboard or PatientDashboard based on the signed-in account's role.
 */

import React from 'react';
import { useAuth } from '../context/AuthContext';
import DoctorDashboard from './DoctorDashboard';
import PatientDashboard from './PatientDashboard';

const Dashboard = () => {
  const { user } = useAuth();
  return user?.role === 'doctor' ? <DoctorDashboard /> : <PatientDashboard />;
};

export default Dashboard;
