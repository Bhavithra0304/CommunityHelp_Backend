const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

router.post(
  '/',
  auth,
  [
    body('request_id').isInt().withMessage('Valid request_id is required'),
    body('message').optional().trim(),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { request_id, message = '' } = req.body;

    try {
      const reqCheck = await pool.query('SELECT id, user_id FROM help_requests WHERE id = $1', [request_id]);
      if (reqCheck.rows.length === 0) {
        return res.status(404).json({ message: 'Help request not found.' });
      }

      if (reqCheck.rows[0].user_id === req.user.id) {
        return res.status(400).json({ message: 'You cannot offer help on your own request.' });
      }

      const result = await pool.query(
        `INSERT INTO offers (request_id, volunteer_id, message)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [request_id, req.user.id, message]
      );

      return res.status(201).json({
        message: 'Your offer has been sent successfully!',
        offer: result.rows[0],
      });
    } catch (err) {
      if (err.code === '23505') {
        // Unique constraint violation — duplicate offer
        return res.status(409).json({ message: 'You have already offered help on this request.' });
      }
      next(err);
    }
  }
);

router.get('/my', auth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT
         o.*,
         hr.title    AS request_title,
         hr.category AS request_category,
         hr.urgency  AS request_urgency,
         hr.location AS request_location,
         u.name      AS requester_name
       FROM offers o
       JOIN help_requests hr ON hr.id = o.request_id
       JOIN users u ON u.id = hr.user_id
       WHERE o.volunteer_id = $1
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );

    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

router.get('/request/:requestId', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT
         o.*,
         u.name  AS volunteer_name,
         u.email AS volunteer_email
       FROM offers o
       JOIN users u ON u.id = o.volunteer_id
       WHERE o.request_id = $1
       ORDER BY o.created_at ASC`,
      [req.params.requestId]
    );

    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
