
const express = require('express');
const { dbReady } = require('../database');

const router = express.Router();

const MASTER_IDENTIFIER = "master_image_auth";

router.post('/verify', async (req, res) => {
  const { selected_image_index, points } = req.body.click_points || {};

  if (
    selected_image_index === undefined ||
    !Array.isArray(points) ||
    points.length < 3 ||
    points.length > 5
  ) {
    return res.status(400).json({
      error: 'Invalid data: select image and 3-5 points'
    });
  }

  try {
    const db = await dbReady;

    const query = db.prepare(`
      SELECT click_points
      FROM image_credentials
      WHERE user_identifier = ?
    `);

    query.bind([MASTER_IDENTIFIER]);

    if (!query.step()) {
      query.free();
      return res.status(404).json({
        error: 'Image password not set up'
      });
    }

    const row = query.getAsObject();
    query.free();

    const storedData = JSON.parse(row.click_points);

    if (storedData.selected_image_index !== selected_image_index) {
      return res.status(401).json({
        error: 'Incorrect image selected'
      });
    }

    const storedPoints = storedData.points;
    const tolerance = 5;

    if (points.length !== storedPoints.length) {
      return res.status(401).json({
        error: 'Incorrect number of points'
      });
    }

    const pointsMatch = points.every((point, index) => {
      const stored = storedPoints[index];

      return (
        Math.abs(point.x - stored.x) <= tolerance &&
        Math.abs(point.y - stored.y) <= tolerance
      );
    });

    if (pointsMatch) {
      return res.json({
        message: 'Verification successful'
      });
    }

    res.status(401).json({
      error: 'Points do not match'
    });

  } catch (error) {
    console.error('Verification error:', error);
    res.status(500).json({
      error: 'Database operation failed'
    });
  }
});

module.exports = router;
