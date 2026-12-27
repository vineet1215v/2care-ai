/**
 * User Controller
 */

const { getUserById, searchUserByEmail, getAllPatients } = require('../models/db');

const getCurrentUser = async (req, res, next) => {
  try {
    const user = await getUserById(req.user.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    next(error);
  }
};

const searchUsers = async (req, res, next) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({ error: 'Email query parameter required' });
    }

    const user = await searchUserByEmail(email);

    // Exclude requesting user from results
    if (user && user.id !== req.user.id) {
      res.json({ users: [user] });
    } else {
      res.json({ users: [] });
    }
  } catch (error) {
    next(error);
  }
};

const getPatients = async (req, res, next) => {
  try {
    if (req.user.role !== 'doctor') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const patients = await getAllPatients();
    res.json({ patients });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCurrentUser,
  searchUsers,
  getPatients
};
