/**
 * Report Service
 */

import api from './api';

export const reportService = {
  async getReports(filters = {}) {
    const params = new URLSearchParams();
    Object.keys(filters).forEach(key => {
      if (filters[key]) params.append(key, filters[key]);
    });
    const response = await api.get(`/reports?${params.toString()}`);
    return response.data;
  },

  async getReportById(id) {
    const response = await api.get(`/reports/${id}`);
    return response.data;
  },

  async uploadReport(formData) {
    const response = await api.post('/reports', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  async downloadReport(id) {
    const response = await api.get(`/reports/${id}/download`, {
      responseType: 'blob'
    });
    return response;
  },

  async deleteReport(id) {
    const response = await api.delete(`/reports/${id}`);
    return response.data;
  }
};
