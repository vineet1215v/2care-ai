/**
 * Authentication Controller
 */

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { createUser, getUserByEmail } = require('../models/db');
const { isValidEmail, isValidPassword } = require('../utils/validators');

const DEFAULT_DOCTOR_DOMAINS = ['hospital.com', 'clinic.com', 'care.med', 'doctor.com'];

/**
 * Silently infers account role without exposing any role selector in the UI.
 * Matches DOCTOR_EMAILS env list, DOCTOR_EMAIL_DOMAINS env list, or dr./doctor./dr_ prefix.
 */
const inferRoleFromEmail = (email) => {
  const normalized = String(email || '').trim().toLowerCase();
  const [localPart = '', domain = ''] = normalized.split('@');

  const explicitDoctors = (process.env.DOCTOR_EMAILS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  if (explicitDoctors.includes(normalized)) {
    return 'doctor';
  }

  const doctorDomains = (process.env.DOCTOR_EMAIL_DOMAINS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  const allowedDomains = doctorDomains.length > 0 ? doctorDomains : DEFAULT_DOCTOR_DOMAINS;

  if (allowedDomains.includes(domain)) {
    return 'doctor';
  }

  if (
    localPart.startsWith('dr.') ||
    localPart.startsWith('doctor.') ||
    localPart.startsWith('dr_')
  ) {
    return 'doctor';
  }

  return 'patient';
};

const register = async (req, res, next) => {
  try {
    const { email, password, full_name, role: requestedRole } = req.body;

    // Validate required fields
    if (!email || !password || !full_name) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Validate email format
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Validate password length
    if (!isValidPassword(password)) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    // Validate full name
    if (full_name.length < 2 || full_name.length > 100) {
      return res.status(400).json({ error: 'Full name must be between 2 and 100 characters' });
    }

    // Check if email already exists
    const existingUser = await getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    // Hash password
    const password_hash = await bcrypt.hash(password, 10);

    // Use explicitly selected role (patient | doctor), falling back to email inference
    const normalizedRole =
      requestedRole === 'doctor' || requestedRole === 'patient'
        ? requestedRole
        : inferRoleFromEmail(email);
    const role = normalizedRole;

    // Create user
    const user = await createUser(email, password_hash, full_name, role);

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role || role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRY || '7d' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role || role
      },
      token
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user
    const user = await getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Compare password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const userRole = user.role || inferRoleFromEmail(user.email);

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: userRole },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRY || '7d' }
    );

    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: userRole
      },
      token
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login
};
