import { Router } from 'express';
import pool from '../db.js';
import { authenticateToken } from '../middleware/auth.js';
import { findBestMatches, haversineDistance } from '../services/matching.js';

const router = Router();

// Run AI matching for a listing
router.post('/match/:listingId', authenticateToken, async (req, res) => {
  try {
    const listingId = req.params.listingId;
    
    // Get the listing
    const [listings] = await pool.query(
      'SELECT * FROM food_listings WHERE id = ? AND status = "available"',
      [listingId]
    );
    
    if (listings.length === 0) {
      return res.status(404).json({ error: 'Listing not found or not available' });
    }
    
    const listing = listings[0];
    
    // Get all active recipients
    const [recipients] = await pool.query(
      'SELECT * FROM users WHERE role = "recipient"'
    );
    
    if (recipients.length === 0) {
      return res.json({ matches: [], message: 'No recipients available' });
    }
    
    // Run AI matching
    const matches = findBestMatches(listing, recipients);
    
    res.json({ 
      listing,
      matches,
      total_recipients_evaluated: recipients.length,
      matches_found: matches.length
    });
  } catch (err) {
    console.error('Matching error:', err);
    res.status(500).json({ error: 'Matching failed' });
  }
});

// Create a donation (accept a match)
router.post('/create', authenticateToken, async (req, res) => {
  try {
    const { listing_id, recipient_id, match_score, match_reasons, distance_km, notes } = req.body;
    
    // Verify listing is available
    const [listings] = await pool.query(
      'SELECT * FROM food_listings WHERE id = ? AND status = "available"',
      [listing_id]
    );
    
    if (listings.length === 0) {
      return res.status(404).json({ error: 'Listing not available' });
    }
    
    // Create donation record
    const [result] = await pool.query(
      `INSERT INTO donations (listing_id, donor_id, recipient_id, status, match_score, match_reasons, distance_km, notes)
       VALUES (?, ?, ?, 'matched', ?, ?, ?, ?)`,
      [listing_id, listings[0].donor_id, recipient_id, match_score || 0, 
       match_reasons ? JSON.stringify(match_reasons) : null, distance_km || 0, notes || null]
    );
    
    // Update listing status
    await pool.query('UPDATE food_listings SET status = "claimed" WHERE id = ?', [listing_id]);
    
    // Create notifications
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, related_id) VALUES 
       (?, 'match', 'New Match Found!', ?, ?),
       (?, 'match', 'Food Available for You!', ?, ?)`,
      [
        listings[0].donor_id, `Your listing "${listings[0].title}" has been matched with a recipient.`, result.insertId,
        recipient_id, `You've been matched with food: "${listings[0].title}" (${listings[0].quantity_kg} kg)`, result.insertId
      ]
    );
    
    const [donation] = await pool.query('SELECT * FROM donations WHERE id = ?', [result.insertId]);
    res.status(201).json(donation[0]);
  } catch (err) {
    console.error('Create donation error:', err);
    res.status(500).json({ error: 'Failed to create donation' });
  }
});

// Accept a donation (recipient)
router.post('/accept/:donationId', authenticateToken, async (req, res) => {
  try {
    const [donations] = await pool.query(
      'SELECT * FROM donations WHERE id = ? AND recipient_id = ? AND status = "matched"',
      [req.params.donationId, req.user.id]
    );
    
    if (donations.length === 0) {
      return res.status(404).json({ error: 'Donation not found or already processed' });
    }
    
    await pool.query(
      'UPDATE donations SET status = "accepted", accepted_at = NOW() WHERE id = ?',
      [req.params.donationId]
    );
    
    // Notify donor
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, related_id) 
       VALUES (?, 'accepted', 'Donation Accepted!', 'Your donation has been accepted and is ready for pickup.', ?)`,
      [donations[0].donor_id, req.params.donationId]
    );
    
    const [updated] = await pool.query('SELECT * FROM donations WHERE id = ?', [req.params.donationId]);
    res.json(updated[0]);
  } catch (err) {
    console.error('Accept donation error:', err);
    res.status(500).json({ error: 'Failed to accept donation' });
  }
});

// Update donation status
router.put('/:id/status', authenticateToken, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['in_transit', 'delivered', 'cancelled'];
    
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: `Status must be one of: ${validStatuses.join(', ')}` });
    }
    
    const [donations] = await pool.query('SELECT * FROM donations WHERE id = ?', [req.params.id]);
    if (donations.length === 0) {
      return res.status(404).json({ error: 'Donation not found' });
    }
    
    const donation = donations[0];
    let updateQuery = 'UPDATE donations SET status = ?';
    const params = [status];
    
    if (status === 'in_transit') {
      updateQuery += ', picked_up_at = NOW()';
    } else if (status === 'delivered') {
      updateQuery += ', delivered_at = NOW()';
      // Update listing status
      await pool.query('UPDATE food_listings SET status = "delivered" WHERE id = ?', [donation.listing_id]);
      // Update recipient stats
      const [listings] = await pool.query('SELECT quantity_kg FROM food_listings WHERE id = ?', [donation.listing_id]);
      if (listings.length > 0) {
        await pool.query(
          'UPDATE users SET total_kg_received = total_kg_received + ? WHERE id = ?',
          [listings[0].quantity_kg, donation.recipient_id]
        );
      }
    } else if (status === 'cancelled') {
      await pool.query('UPDATE food_listings SET status = "available" WHERE id = ?', [donation.listing_id]);
    }
    
    updateQuery += ' WHERE id = ?';
    params.push(req.params.id);
    
    await pool.query(updateQuery, params);
    
    // Notification
    const notifyUserId = status === 'delivered' ? donation.donor_id : donation.recipient_id;
    const notifTitle = status === 'delivered' ? 'Delivery Confirmed!' : status === 'in_transit' ? 'Pickup In Progress' : 'Donation Cancelled';
    const notifMsg = status === 'delivered' ? 'The food has been successfully delivered!' : status === 'in_transit' ? 'The food is being picked up.' : 'The donation has been cancelled.';
    
    await pool.query(
      'INSERT INTO notifications (user_id, type, title, message, related_id) VALUES (?, ?, ?, ?, ?)',
      [notifyUserId, status === 'delivered' ? 'delivered' : 'system', notifTitle, notifMsg, req.params.id]
    );
    
    const [updated] = await pool.query('SELECT * FROM donations WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (err) {
    console.error('Update donation status error:', err);
    res.status(500).json({ error: 'Failed to update donation status' });
  }
});

// Get donations for current user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { status, role } = req.query;
    
    let query = `
      SELECT d.*, fl.title as listing_title, fl.food_type, fl.quantity_kg, fl.expiry_time,
             fl.lat as listing_lat, fl.lng as listing_lng, fl.image_url,
             donor.name as donor_name, donor.org_name as donor_org,
             recip.name as recipient_name, recip.org_name as recipient_org
      FROM donations d
      JOIN food_listings fl ON d.listing_id = fl.id
      JOIN users donor ON d.donor_id = donor.id
      JOIN users recip ON d.recipient_id = recip.id
      WHERE (d.donor_id = ? OR d.recipient_id = ?)
    `;
    const params = [req.user.id, req.user.id];
    
    if (status) {
      query += ' AND d.status = ?';
      params.push(status);
    }
    
    query += ' ORDER BY d.matched_at DESC';
    
    const [donations] = await pool.query(query, params);
    res.json(donations);
  } catch (err) {
    console.error('Fetch donations error:', err);
    res.status(500).json({ error: 'Failed to fetch donations' });
  }
});

// Get notifications
router.get('/notifications', authenticateToken, async (req, res) => {
  try {
    const [notifications] = await pool.query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [req.user.id]
    );
    res.json(notifications);
  } catch (err) {
    console.error('Fetch notifications error:', err);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// Mark notification as read
router.put('/notifications/:id/read', authenticateToken, async (req, res) => {
  try {
    await pool.query(
      'UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Marked as read' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to mark notification' });
  }
});

export default router;
