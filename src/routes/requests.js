const express = require('express');
const { body, query, validationResult } = require('express-validator');
const pool = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { category, urgency } = req.query;

    let sql = `
      SELECT
        hr.*,
        u.name   AS requester_name,
        u.email  AS requester_email,
        COUNT(o.id)::int AS offers_count
      FROM help_requests hr
      JOIN users u ON u.id = hr.user_id
      LEFT JOIN offers o ON o.request_id = hr.id
    `;
    const params = [];
    const conditions = [];

    if (category) {
      params.push(category);
      conditions.push(`hr.category = $${params.length}`);
    }
    if (urgency) {
      params.push(urgency);
      conditions.push(`hr.urgency = $${params.length}`);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' GROUP BY hr.id, u.name, u.email ORDER BY hr.created_at DESC';

    const result = await pool.query(sql, params);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT
        hr.*,
        u.name  AS requester_name,
        u.email AS requester_email,
        COUNT(o.id)::int AS offers_count
       FROM help_requests hr
       JOIN users u ON u.id = hr.user_id
       LEFT JOIN offers o ON o.request_id = hr.id
       WHERE hr.id = $1
       GROUP BY hr.id, u.name, u.email`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Request not found.' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  auth,
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('category').notEmpty().withMessage('Category is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('location').trim().notEmpty().withMessage('Location is required'),
    body('urgency').isIn(['Low', 'Medium', 'High', 'Urgent']).withMessage('Invalid urgency level'),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, category, description, location, urgency, contact_note = '' } = req.body;

    try {
      const result = await pool.query(
        `INSERT INTO help_requests
           (user_id, title, category, description, location, urgency, contact_note)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [req.user.id, title, category, description, location, urgency, contact_note]
      );

      return res.status(201).json({
        message: 'Help request submitted successfully.',
        request: result.rows[0],
      });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/:id', auth, async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, user_id FROM help_requests WHERE id = $1',
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Request not found.' });
    }

    if (result.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only delete your own requests.' });
    }

    await pool.query('DELETE FROM help_requests WHERE id = $1', [req.params.id]);
    return res.json({ message: 'Request deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
