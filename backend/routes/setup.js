
const express = require('express');
const { dbReady, saveDatabase } = require('../database');

const router = express.Router();

const SHARED_IMAGES = [
  "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1426604966848-d7adac402bff?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop",
  "https://images.unsplash.com/photo-1472214103451-9374bd1c798e?w=400&h=400&fit=crop",
];

const MASTER_IDENTIFIER = "master_image_auth";

router.post('/setup', async (req, res) => {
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

    const check = db.prepare(
      'SELECT id FROM image_credentials WHERE user_identifier = ?'
    );

    check.bind([MASTER_IDENTIFIER]);
    const exists = check.step();
    check.free();

    const clickPointsData = JSON.stringify({
      selected_image_index,
      points
    });

    const imageUrls = JSON.stringify(SHARED_IMAGES);

    if (exists) {
      const update = db.prepare(`
        UPDATE image_credentials
        SET click_points = ?, image_urls = ?
        WHERE user_identifier = ?
      `);

      update.run([clickPointsData, imageUrls, MASTER_IDENTIFIER]);
      update.free();

      saveDatabase();

      return res.json({ message: 'Points updated successfully' });
    }

    const insert = db.prepare(`
      INSERT INTO image_credentials
      (user_identifier, click_points, image_urls)
      VALUES (?, ?, ?)
    `);

    insert.run([MASTER_IDENTIFIER, clickPointsData, imageUrls]);
    insert.free();

    saveDatabase();

    res.json({ message: 'Points saved successfully' });

  } catch (error) {
    console.error('Setup error:', error);
    res.status(500).json({ error: 'Database operation failed' });
  }
});

module.exports = router;
