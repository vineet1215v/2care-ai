/**
 * User Controller
 */

const { getUserById, searchUserByEmail } = require('../models/db');

const getCurrentUser = (req, res, next) => {
  try {
    const user = getUserById(req.user.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    next(error);
  }
};

const searchUsers = (req, res, next) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({ error: 'Email query parameter required' });
    }

    const user = searchUserByEmail(email);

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

module.exports = {
  getCurrentUser,
  searchUsers
};
