import { Router } from 'express';
import pool from '../db.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

// Get all available listings (with optional filters)
router.get('/', async (req, res) => {
  try {
    const { food_type, status, min_kg, max_kg, lat, lng, radius_km } = req.query;
    
    let query = `
      SELECT fl.*, u.name as donor_name, u.org_name as donor_org, u.phone as donor_phone,
             u.reliability_score as donor_reliability
      FROM food_listings fl
      JOIN users u ON fl.donor_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (food_type) {
      query += ' AND fl.food_type = ?';
      params.push(food_type);
    }

    if (status) {
      query += ' AND fl.status = ?';
      params.push(status);
    } else {
      query += ' AND fl.status = "available"';
    }

    if (min_kg) {
      query += ' AND fl.quantity_kg >= ?';
      params.push(parseFloat(min_kg));
    }

    if (max_kg) {
      query += ' AND fl.quantity_kg <= ?';
      params.push(parseFloat(max_kg));
    }

    // Distance-based filtering using Haversine approximation in SQL
    if (lat && lng && radius_km) {
      query += ` AND (
        6371 * ACOS(
          LEAST(1.0, COS(RADIANS(?)) * COS(RADIANS(fl.lat)) * COS(RADIANS(fl.lng) - RADIANS(?)) +
          SIN(RADIANS(?)) * SIN(RADIANS(fl.lat)))
        )
      ) <= ?`;
      params.push(parseFloat(lat), parseFloat(lng), parseFloat(lat), parseFloat(radius_km));
    }

    query += ' ORDER BY fl.created_at DESC';

    const [listings] = await pool.query(query, params);
    res.json(listings);
  } catch (err) {
    console.error('Listings fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch listings' });
  }
});

// Get single listing
router.get('/:id', async (req, res) => {
  try {
    const [listings] = await pool.query(
      `SELECT fl.*, u.name as donor_name, u.org_name as donor_org, u.phone as donor_phone, u.address as donor_address,
              u.lat as donor_lat, u.lng as donor_lng
       FROM food_listings fl 
       JOIN users u ON fl.donor_id = u.id 
       WHERE fl.id = ?`,
      [req.params.id]
    );
    
    if (listings.length === 0) {
      return res.status(404).json({ error: 'Listing not found' });
    }
    
    res.json(listings[0]);
  } catch (err) {
    console.error('Listing fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch listing' });
  }
});

// Create new listing (donor only)
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { title, description, food_type, quantity_kg, quantity_servings, pickup_address, pickup_instructions, lat, lng, expiry_time, image_url, is_perishable, requires_refrigeration, allergens } = req.body;

    if (!title || !food_type || !quantity_kg || !expiry_time) {
      return res.status(400).json({ error: 'Title, food type, quantity, and expiry time are required' });
    }

    // Get donor location if not provided
    let listingLat = lat, listingLng = lng;
    if (!listingLat || !listingLng) {
      const [users] = await pool.query('SELECT lat, lng, address FROM users WHERE id = ?', [req.user.id]);
      if (users.length > 0) {
        listingLat = listingLat || users[0].lat;
        listingLng = listingLng || users[0].lng;
      }
    }

    const [result] = await pool.query(
      `INSERT INTO food_listings (donor_id, title, description, food_type, quantity_kg, quantity_servings, 
       pickup_address, pickup_instructions, lat, lng, expiry_time, image_url, is_perishable, requires_refrigeration, allergens)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, title, description || null, food_type, quantity_kg, quantity_servings || null,
       pickup_address || null, pickup_instructions || null, listingLat, listingLng,
       expiry_time, image_url || null, is_perishable !== false, requires_refrigeration || false,
       allergens ? JSON.stringify(allergens) : null]
    );

    // Update donor stats
    await pool.query(
      'UPDATE users SET total_donations = total_donations + 1, total_kg_donated = total_kg_donated + ? WHERE id = ?',
      [quantity_kg, req.user.id]
    );

    const [newListing] = await pool.query('SELECT * FROM food_listings WHERE id = ?', [result.insertId]);
    res.status(201).json(newListing[0]);
  } catch (err) {
    console.error('Create listing error:', err);
    res.status(500).json({ error: 'Failed to create listing' });
  }
});

// Update listing
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const [existing] = await pool.query('SELECT * FROM food_listings WHERE id = ? AND donor_id = ?', [req.params.id, req.user.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Listing not found or unauthorized' });
    }

    const { title, description, food_type, quantity_kg, quantity_servings, status, expiry_time, pickup_address, pickup_instructions } = req.body;

    await pool.query(
      `UPDATE food_listings SET 
       title = COALESCE(?, title), description = COALESCE(?, description),
       food_type = COALESCE(?, food_type), quantity_kg = COALESCE(?, quantity_kg),
       quantity_servings = COALESCE(?, quantity_servings), status = COALESCE(?, status),
       expiry_time = COALESCE(?, expiry_time), pickup_address = COALESCE(?, pickup_address),
       pickup_instructions = COALESCE(?, pickup_instructions)
       WHERE id = ?`,
      [title, description, food_type, quantity_kg, quantity_servings, status, expiry_time, pickup_address, pickup_instructions, req.params.id]
    );

    const [updated] = await pool.query('SELECT * FROM food_listings WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (err) {
    console.error('Update listing error:', err);
    res.status(500).json({ error: 'Failed to update listing' });
  }
});

// Delete listing
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM food_listings WHERE id = ? AND donor_id = ?', [req.params.id, req.user.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Listing not found or unauthorized' });
    }
    res.json({ message: 'Listing deleted' });
  } catch (err) {
    console.error('Delete listing error:', err);
    res.status(500).json({ error: 'Failed to delete listing' });
  }
});

export default router;
