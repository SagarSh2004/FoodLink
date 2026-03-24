import { Router } from 'express';
import pool from '../db.js';

const router = Router();

// Overview stats
router.get('/overview', async (req, res) => {
  try {
    const [totalDonations] = await pool.query('SELECT COUNT(*) as count FROM donations WHERE status = "delivered"');
    const [totalKgSaved] = await pool.query('SELECT COALESCE(SUM(fl.quantity_kg), 0) as total FROM donations d JOIN food_listings fl ON d.listing_id = fl.id WHERE d.status = "delivered"');
    const [activeDonors] = await pool.query('SELECT COUNT(DISTINCT id) as count FROM users WHERE role = "donor"');
    const [activeRecipients] = await pool.query('SELECT COUNT(DISTINCT id) as count FROM users WHERE role = "recipient"');
    const [activeListings] = await pool.query('SELECT COUNT(*) as count FROM food_listings WHERE status = "available"');
    const [pendingDonations] = await pool.query('SELECT COUNT(*) as count FROM donations WHERE status IN ("matched", "accepted", "in_transit")');

    // Estimate meals (1 meal ≈ 0.5 kg)
    const totalMeals = Math.round(totalKgSaved[0].total / 0.5);
    // Estimate CO2 saved (1 kg food waste ≈ 2.5 kg CO2e)
    const co2Saved = Math.round(totalKgSaved[0].total * 2.5);

    res.json({
      total_donations_completed: totalDonations[0].count,
      total_kg_saved: totalKgSaved[0].total,
      total_meals_provided: totalMeals,
      co2_saved_kg: co2Saved,
      active_donors: activeDonors[0].count,
      active_recipients: activeRecipients[0].count,
      active_listings: activeListings[0].count,
      pending_donations: pendingDonations[0].count,
    });
  } catch (err) {
    console.error('Analytics overview error:', err);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// Donation trends (last 30 days)
router.get('/trends', async (req, res) => {
  try {
    const [daily] = await pool.query(`
      SELECT DATE(matched_at) as date, COUNT(*) as donations, 
             COALESCE(SUM(fl.quantity_kg), 0) as kg_donated
      FROM donations d
      JOIN food_listings fl ON d.listing_id = fl.id
      WHERE d.matched_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      GROUP BY DATE(matched_at)
      ORDER BY date ASC
    `);

    const [byFoodType] = await pool.query(`
      SELECT fl.food_type, COUNT(*) as count, COALESCE(SUM(fl.quantity_kg), 0) as total_kg
      FROM donations d
      JOIN food_listings fl ON d.listing_id = fl.id
      GROUP BY fl.food_type
      ORDER BY count DESC
    `);

    const [byStatus] = await pool.query(`
      SELECT status, COUNT(*) as count FROM donations GROUP BY status
    `);

    const [hourlyPattern] = await pool.query(`
      SELECT HOUR(created_at) as hour, COUNT(*) as count
      FROM food_listings
      GROUP BY HOUR(created_at)
      ORDER BY hour
    `);

    res.json({
      daily_donations: daily,
      by_food_type: byFoodType,
      by_status: byStatus,
      hourly_pattern: hourlyPattern,
    });
  } catch (err) {
    console.error('Analytics trends error:', err);
    res.status(500).json({ error: 'Failed to fetch trends' });
  }
});

// Impact metrics
router.get('/impact', async (req, res) => {
  try {
    const [topDonors] = await pool.query(`
      SELECT u.name, u.org_name, u.total_donations, u.total_kg_donated
      FROM users u WHERE u.role = 'donor' AND u.total_donations > 0
      ORDER BY u.total_kg_donated DESC LIMIT 10
    `);

    const [topRecipients] = await pool.query(`
      SELECT u.name, u.org_name, u.total_kg_received
      FROM users u WHERE u.role = 'recipient' AND u.total_kg_received > 0
      ORDER BY u.total_kg_received DESC LIMIT 10
    `);

    const [avgMatchScore] = await pool.query(`
      SELECT AVG(match_score) as avg_score FROM donations WHERE match_score > 0
    `);

    const [avgDeliveryTime] = await pool.query(`
      SELECT AVG(TIMESTAMPDIFF(HOUR, matched_at, delivered_at)) as avg_hours
      FROM donations WHERE status = 'delivered' AND delivered_at IS NOT NULL
    `);

    res.json({
      top_donors: topDonors,
      top_recipients: topRecipients,
      avg_match_score: avgMatchScore[0].avg_score || 0,
      avg_delivery_time_hours: avgDeliveryTime[0].avg_hours || 0,
    });
  } catch (err) {
    console.error('Analytics impact error:', err);
    res.status(500).json({ error: 'Failed to fetch impact data' });
  }
});

// Leaderboard
router.get('/leaderboard', async (req, res) => {
  try {
    const [donors] = await pool.query(`
      SELECT u.id, u.name, u.org_name, u.total_donations, u.total_kg_donated, u.reliability_score
      FROM users u WHERE u.role = 'donor'
      ORDER BY u.total_kg_donated DESC LIMIT 20
    `);

    const [recipients] = await pool.query(`
      SELECT u.id, u.name, u.org_name, u.total_kg_received
      FROM users u WHERE u.role = 'recipient'
      ORDER BY u.total_kg_received DESC LIMIT 20
    `);

    res.json({ donors, recipients });
  } catch (err) {
    console.error('Leaderboard error:', err);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

export default router;
