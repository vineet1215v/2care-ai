/**
 * Report Controller
 */

const path = require('path');
const fs = require('fs');
const {
  createReport,
  getReportById,
  getReportsByUserId,
  getSharedReports,
  getAllReportsForDoctor,
  countAllReportsForDoctor,
  deleteReport,
  countUserReports,
  countSharedReports,
  createVital,
  getVitalsByReportId,
  checkUserHasReportAccess,
  createAnnotation,
  getAnnotationsByReportId,
  getAnnotationById,
  deleteAnnotation
} = require('../models/db');
const { isValidReportType, isValidDate } = require('../utils/validators');
const { deleteFile, getMimeType } = require('../utils/fileHelpers');

const uploadReport = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { title, report_type, report_date, vitals } = req.body;

    // Validate required fields
    if (!title || !report_type || !report_date) {
      // Delete uploaded file if validation fails
      deleteFile(req.file.path);
      return res.status(400).json({ error: 'Title, report_type, and report_date are required' });
    }

    // Validate report type
    if (!isValidReportType(report_type)) {
      deleteFile(req.file.path);
      return res.status(400).json({ error: 'Invalid report_type' });
    }

    // Validate date
    if (!isValidDate(report_date)) {
      deleteFile(req.file.path);
      return res.status(400).json({ error: 'Invalid report_date' });
    }

    // Determine file type
    const file_type = req.file.mimetype.startsWith('image/') ? 'IMAGE' : 'PDF';

    // Create relative file path
    const file_path = path.join(req.user.id.toString(), req.file.filename);

    // Create report
    const report = await createReport(
      req.user.id,
      title,
      report_type,
      file_path,
      file_type,
      report_date
    );

    // Process vitals if provided
    let vitalsData = [];
    if (vitals) {
      try {
        const vitalsArray = JSON.parse(vitals);
        for (const vital of vitalsArray) {
          const vitalRecord = await createVital(
            report.id,
            vital.vital_type,
            vital.value,
            vital.unit,
            report_date
          );
          vitalsData.push(vitalRecord);
        }
      } catch (error) {
        console.error('Error parsing vitals:', error);
      }
    }

    res.status(201).json({
      message: 'Report uploaded successfully',
      report: {
        ...report,
        vitals: vitalsData
      }
    });
  } catch (error) {
    // Clean up file if error occurs
    if (req.file) {
      deleteFile(req.file.path);
    }
    next(error);
  }
};

const getAllReports = async (req, res, next) => {
  try {
    const { report_type, vital_type, start_date, end_date, page = 1, limit = 20 } = req.query;

    const filters = {
      report_type,
      vital_type,
      start_date,
      end_date
    };

    const pageNum = parseInt(page);
    const limitNum = Math.min(parseInt(limit), 100); // Max 100 per page
    const offset = (pageNum - 1) * limitNum;

    const pagination = { limit: limitNum, offset };

    // Doctors see all patient records across the system
    if (req.user.role === 'doctor') {
      const doctorReports = await getAllReportsForDoctor(filters, pagination);
      const formatted = await Promise.all(
        doctorReports.map(async (report) => ({
          ...report,
          is_owner: report.user_id === req.user.id,
          shared_by: report.user_id === req.user.id ? null : report.patient_name,
          vitals_count: (await getVitalsByReportId(report.id)).length
        }))
      );
      const total = await countAllReportsForDoctor(filters);
      return res.json({
        reports: formatted,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          total_pages: Math.ceil(total / limitNum)
        }
      });
    }

    // Patients see strictly their own reports (+ explicitly shared with them)
    const ownReports = await getReportsByUserId(req.user.id, filters, pagination);

    // Get shared reports
    const sharedReports = await getSharedReports(req.user.id, filters, pagination);

    // Combine and format reports
    const formattedOwnReports = await Promise.all(
      ownReports.map(async (report) => ({
        ...report,
        is_owner: true,
        shared_by: null,
        vitals_count: (await getVitalsByReportId(report.id)).length
      }))
    );

    const formattedSharedReports = await Promise.all(
      sharedReports.map(async (report) => ({
        ...report,
        is_owner: false,
        shared_by: report.shared_by_name,
        vitals_count: (await getVitalsByReportId(report.id)).length
      }))
    );

    const allReports = [...formattedOwnReports, ...formattedSharedReports];

    // Sort by date
    allReports.sort((a, b) => new Date(b.report_date) - new Date(a.report_date));

    // Calculate total count
    const totalOwn = await countUserReports(req.user.id, filters);
    const totalShared = await countSharedReports(req.user.id, filters);
    const total = totalOwn + totalShared;

    res.json({
      reports: allReports.slice(0, limitNum),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        total_pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    next(error);
  }
};

const getReportDetails = async (req, res, next) => {
  try {
    const reportId = req.params.id;

    // Check if user has access (doctors can review all patient records)
    if (req.user.role !== 'doctor' && !(await checkUserHasReportAccess(req.user.id, reportId))) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const report = await getReportById(reportId);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    // Get vitals
    const vitals = await getVitalsByReportId(reportId);

    // Get owner info
    const { getUserById } = require('../models/db');
    const owner = await getUserById(report.user_id);

    res.json({
      ...report,
      is_owner: report.user_id === req.user.id,
      owner_name: owner ? owner.full_name : 'Patient',
      vitals
    });
  } catch (error) {
    next(error);
  }
};

const downloadReport = async (req, res, next) => {
  try {
    const reportId = req.params.id;

    // Check if user has access (doctors can review all patient records)
    if (req.user.role !== 'doctor' && !(await checkUserHasReportAccess(req.user.id, reportId))) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const report = await getReportById(reportId);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    // Construct full file path
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    const filePath = path.join(uploadDir, report.file_path);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Report file not found' });
    }

    // Set content type
    const mimeType = getMimeType(filePath);
    res.setHeader('Content-Type', mimeType);

    // Set content disposition
    if (report.file_type === 'PDF') {
      res.setHeader('Content-Disposition', 'inline');
    } else {
      res.setHeader('Content-Disposition', `attachment; filename="${path.basename(filePath)}"`);
    }

    // Send file
    res.sendFile(path.resolve(filePath));
  } catch (error) {
    next(error);
  }
};

const deleteReportById = async (req, res, next) => {
  try {
    const reportId = req.params.id;

    const report = await getReportById(reportId);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    // Check if user is owner
    if (report.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Only owner can delete reports' });
    }

    // Delete from database (cascades to vitals and shared_access)
    await deleteReport(reportId);

    // Delete physical file
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    const filePath = path.join(uploadDir, report.file_path);
    deleteFile(filePath);

    res.json({ message: 'Report deleted successfully' });
  } catch (error) {
    next(error);
  }
};

const getReportAnnotations = async (req, res, next) => {
  try {
    const reportId = req.params.id;
    if (req.user.role !== 'doctor' && !(await checkUserHasReportAccess(req.user.id, reportId))) {
      return res.status(403).json({ error: 'Access denied' });
    }
    const annotations = await getAnnotationsByReportId(reportId);
    res.json({ annotations });
  } catch (error) {
    next(error);
  }
};

const addReportAnnotation = async (req, res, next) => {
  try {
    const reportId = req.params.id;
    if (req.user.role !== 'doctor' && !(await checkUserHasReportAccess(req.user.id, reportId))) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { label, severity = 'High', note = '', x_pct, y_pct, w_pct = 0, h_pct = 0 } = req.body;
    if (!label || x_pct === undefined || y_pct === undefined) {
      return res.status(400).json({ error: 'label, x_pct, and y_pct are required' });
    }

    const validSeverities = ['Critical', 'High', 'Moderate', 'Note'];
    const safeSeverity = validSeverities.includes(severity) ? severity : 'High';

    const annotation = await createAnnotation(
      reportId,
      req.user.id,
      String(label).trim().slice(0, 80),
      safeSeverity,
      String(note || '').trim().slice(0, 300),
      Number(x_pct),
      Number(y_pct),
      Number(w_pct || 0),
      Number(h_pct || 0)
    );

    res.status(201).json({ annotation });
  } catch (error) {
    next(error);
  }
};

const removeReportAnnotation = async (req, res, next) => {
  try {
    const { id: reportId, annotationId } = req.params;
    const annotation = await getAnnotationById(annotationId);
    if (!annotation || String(annotation.report_id) !== String(reportId)) {
      return res.status(404).json({ error: 'Annotation not found' });
    }

    const report = await getReportById(reportId);
    const canDelete =
      req.user.role === 'doctor' ||
      annotation.user_id === req.user.id ||
      (report && report.user_id === req.user.id);

    if (!canDelete) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await deleteAnnotation(annotationId);
    res.json({ message: 'Annotation deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadReport,
  getAllReports,
  getReportDetails,
  downloadReport,
  deleteReportById,
  getReportAnnotations,
  addReportAnnotation,
  removeReportAnnotation
};
