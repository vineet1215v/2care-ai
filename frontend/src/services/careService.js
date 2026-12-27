/**
 * Care Service — Medication Schedules, Logs & Daily Check-ins
 */

import api from './api';

export const careService = {
  async getMedications(params = {}) {
    const query = new URLSearchParams(params).toString();
    const response = await api.get(`/care/medications${query ? `?${query}` : ''}`);
    return response.data;
  },

  async addMedication(payload) {
    const response = await api.post('/care/medications', payload);
    return response.data;
  },

  async logDose(medicationId, status = 'taken') {
    const response = await api.post(`/care/medications/${medicationId}/log`, { status });
    return response.data;
  },

  async deleteMedication(medicationId) {
    const response = await api.delete(`/care/medications/${medicationId}`);
    return response.data;
  },

  async getCheckins(scope) {
    const response = await api.get(`/care/checkins${scope ? `?scope=${scope}` : ''}`);
    return response.data;
  },

  async submitCheckin(payload) {
    const response = await api.post('/care/checkins', payload);
    return response.data;
  }
};
