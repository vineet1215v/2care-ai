/**
 * Share Controller
 */

const {
  getReportById,
  searchUserByEmail,
  createSharedAccess,
  getSharedAccessByReportId,
  deleteSharedAccess,
  getSharedAccessById,
  checkExistingShare
} = require('../models/db');
const { isFutureDate } = require('../utils/validators');

const shareReport = async (req, res, next) => {
  try {
    const { report_id, shared_with_email, expires_at } = req.body;

    // Validate report exists and user is owner
    const report = await getReportById(report_id);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    if (report.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Only owner can share reports' });
    }

    // Find user by email
    const sharedWithUser = await searchUserByEmail(shared_with_email);
    if (!sharedWithUser) {
      return res.status(404).json({ error: 'User with email not found' });
    }

    // Check not sharing with self
    if (sharedWithUser.id === req.user.id) {
      return res.status(400).json({ error: 'Cannot share report with yourself' });
    }

    // Check if already shared
    const existingShare = await checkExistingShare(report_id, sharedWithUser.id);
    if (existingShare) {
      return res.status(409).json({ error: 'Report already shared with this user' });
    }

    // Validate expiration date if provided
    if (expires_at && !isFutureDate(expires_at)) {
      return res.status(400).json({ error: 'Expiration date must be in the future' });
    }

    // Create shared access
    const sharedAccess = await createSharedAccess(
      report_id,
      req.user.id,
      sharedWithUser.id,
      expires_at || null
    );

    res.status(201).json({
      message: 'Report shared successfully',
      shared_access: {
        id: sharedAccess.id,
        report_id: report_id,
        report_title: report.title,
        shared_with_user_id: sharedWithUser.id,
        shared_with_email: sharedWithUser.email,
        shared_with_name: sharedWithUser.full_name,
        access_type: 'read',
        shared_at: new Date().toISOString(),
        expires_at: expires_at || null
      }
    });
  } catch (error) {
    next(error);
  }
};

const getSharedWith = async (req, res, next) => {
  try {
    const reportId = req.params.reportId;

    // Validate report exists and user is owner
    const report = await getReportById(reportId);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    if (report.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get shared access list
    const sharedList = await getSharedAccessByReportId(reportId);

    const formattedList = sharedList.map(sa => {
      const isExpired = sa.expires_at && new Date(sa.expires_at) < new Date();
      return {
        id: sa.id,
        user_id: sa.shared_with_user_id,
        email: sa.email,
        full_name: sa.full_name,
        access_type: sa.access_type,
        shared_at: sa.shared_at,
        expires_at: sa.expires_at,
        is_expired: isExpired
      };
    });

    res.json({
      report_id: parseInt(reportId),
      report_title: report.title,
      shared_with: formattedList
    });
  } catch (error) {
    next(error);
  }
};

const revokeAccess = async (req, res, next) => {
  try {
    const shareId = req.params.shareId;

    // Get shared access record
    const sharedAccess = await getSharedAccessById(shareId);
    if (!sharedAccess) {
      return res.status(404).json({ error: 'Shared access not found' });
    }

    // Verify user is owner
    if (sharedAccess.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Only owner can revoke access' });
    }

    // Delete shared access
    await deleteSharedAccess(shareId);

    res.json({ message: 'Access revoked successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  shareReport,
  getSharedWith,
  revokeAccess
};
