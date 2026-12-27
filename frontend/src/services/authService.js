/**
 * Authentication Service
 */

import api from './api';

export const authService = {
  async login(email, password) {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },

  async register(email, password, full_name, role = 'patient') {
    const response = await api.post('/auth/register', { email, password, full_name, role });
    return response.data;
  },

  async getCurrentUser() {
    const response = await api.get('/users/me');
    return response.data;
  },

  async searchUsers(email) {
    const response = await api.get(`/users/search?email=${email}`);
    return response.data;
  },

  async getPatients() {
    const response = await api.get('/users/patients');
    return response.data;
  }
};
