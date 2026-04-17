const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/me', auth, async (req, res, next) => {
  try {
    const [userResult, reqCount, offerCount] = await Promise.all([
      pool.query('SELECT id, name, email, bio, created_at FROM users WHERE id = $1', [req.user.id]),
      pool.query('SELECT COUNT(*) FROM help_requests WHERE user_id = $1', [req.user.id]),
      pool.query('SELECT COUNT(*) FROM offers WHERE volunteer_id = $1', [req.user.id]),
    ]);

    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const user = userResult.rows[0];

    return res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      bio: user.bio,
      memberSince: new Date(user.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long' }),
      requestsCount: parseInt(reqCount.rows[0].count),
      helpsCount: parseInt(offerCount.rows[0].count),
    });
  } catch (err) {
    next(err);
  }
});

router.put(
  '/me',
  auth,
  [
    body('name').trim().notEmpty().withMessage('Name cannot be empty'),
    body('bio').optional().trim(),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, bio = '' } = req.body;

    try {
      const result = await pool.query(
        `UPDATE users SET name = $1, bio = $2
         WHERE id = $3
         RETURNING id, name, email, bio, created_at`,
        [name, bio, req.user.id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ message: 'User not found.' });
      }

      const user = result.rows[0];

      return res.json({
        message: 'Profile updated successfully.',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          bio: user.bio,
          memberSince: new Date(user.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long' }),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
