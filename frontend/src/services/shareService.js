/**
 * Share Service
 */

import api from './api';

export const shareService = {
  async shareReport(reportId, email, expiresAt = null) {
    const response = await api.post('/share', {
      report_id: reportId,
      shared_with_email: email,
      expires_at: expiresAt
    });
    return response.data;
  },

  async getSharedWith(reportId) {
    const response = await api.get(`/share/report/${reportId}`);
    return response.data;
  },

  async revokeAccess(shareId) {
    const response = await api.delete(`/share/${shareId}`);
    return response.data;
  }
};
