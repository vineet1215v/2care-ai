/**
 * Vital Controller
 */

const {
  getVitalTypes,
  getVitalTrends,
  getAllVitalTypes,
  getAllVitalTrends
} = require('../models/db');

const getVitalTypesList = async (req, res, next) => {
  try {
    const vitalTypes =
      req.user.role === 'doctor'
        ? await getAllVitalTypes()
        : await getVitalTypes(req.user.id);

    const formattedTypes = vitalTypes.map(vt => ({
      vital_type: vt.vital_type,
      count: vt.count,
      latest_value: vt.latest_value,
      latest_unit: vt.latest_unit,
      latest_date: vt.latest_date
    }));

    res.json({ vital_types: formattedTypes });
  } catch (error) {
    next(error);
  }
};

const getTrends = async (req, res, next) => {
  try {
    const { vital_type, start_date, end_date } = req.query;

    if (!vital_type) {
      return res.status(400).json({ error: 'vital_type parameter required' });
    }

    const dateFilters = { start_date, end_date };

    const data =
      req.user.role === 'doctor'
        ? await getAllVitalTrends(vital_type, dateFilters)
        : await getVitalTrends(req.user.id, vital_type, dateFilters);

    // Format data
    const formattedData = data.map(v => ({
      value: v.value,
      unit: v.unit,
      recorded_at: v.recorded_at,
      report_id: v.report_id,
      report_title: v.report_title
    }));

    // Calculate statistics
    const values = data.map(v => v.value);
    const statistics = {
      min: values.length > 0 ? Math.min(...values) : 0,
      max: values.length > 0 ? Math.max(...values) : 0,
      average: values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0,
      count: values.length
    };

    res.json({
      vital_type,
      data: formattedData,
      statistics
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getVitalTypesList,
  getTrends
};
