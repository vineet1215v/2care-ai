/**
 * Vital Service
 */

import api from './api';

export const vitalService = {
  async getVitalTypes() {
    const response = await api.get('/vitals/types');
    return response.data;
  },

  async getVitalTrends(vitalType, filters = {}) {
    const params = new URLSearchParams({ vital_type: vitalType });
    Object.keys(filters).forEach(key => {
      if (filters[key]) params.append(key, filters[key]);
    });
    const response = await api.get(`/vitals/trends?${params.toString()}`);
    return response.data;
  }
};
