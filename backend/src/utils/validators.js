/**
 * Input validation utilities
 */

const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const isValidPassword = (password) => {
  return password && password.length >= 8;
};

const isValidReportType = (type) => {
  const validTypes = ['Blood Test', 'X-Ray', 'MRI', 'Prescription', 'Other'];
  return validTypes.includes(type);
};

const isValidDate = (dateString) => {
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date);
};

const isFutureDate = (dateString) => {
  const date = new Date(dateString);
  return date > new Date();
};

module.exports = {
  isValidEmail,
  isValidPassword,
  isValidReportType,
  isValidDate,
  isFutureDate
};
