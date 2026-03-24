import { Router } from 'express';
import bcrypt from 'bcryptjs';
import pool from '../db.js';
import { generateToken, authenticateToken } from '../middleware/auth.js';

const router = Router();

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, org_name, org_type, phone, address, lat, lng, capacity_kg, accepted_food_types, bio } = req.body;
    
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: 'Name, email, password, and role are required' });
    }

    if (!['donor', 'recipient'].includes(role)) {
      return res.status(400).json({ error: 'Role must be donor or recipient' });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const password_hash = await bcrypt.hash(password, 12);
    const acceptedTypes = accepted_food_types ? JSON.stringify(accepted_food_types) : null;

    const [result] = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, org_name, org_type, phone, address, lat, lng, capacity_kg, accepted_food_types, bio)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, email, password_hash, role, org_name || null, org_type || null, phone || null, address || null, lat || null, lng || null, capacity_kg || 0, acceptedTypes, bio || null]
    );

    const user = { id: result.insertId, name, email, role };
    const token = generateToken(user);

    res.status(201).json({ user, token });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = generateToken(user);
    const { password_hash, ...userWithoutPassword } = user;

    res.json({ user: userWithoutPassword, token });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get current user profile
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    const { password_hash, ...user } = users[0];
    res.json(user);
  } catch (err) {
    console.error('Profile error:', err);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Update profile
router.put('/me', authenticateToken, async (req, res) => {
  try {
    const { name, phone, address, lat, lng, org_name, org_type, capacity_kg, accepted_food_types, bio } = req.body;
    const acceptedTypes = accepted_food_types ? JSON.stringify(accepted_food_types) : undefined;

    await pool.query(
      `UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone), 
       address = COALESCE(?, address), lat = COALESCE(?, lat), lng = COALESCE(?, lng),
       org_name = COALESCE(?, org_name), org_type = COALESCE(?, org_type),
       capacity_kg = COALESCE(?, capacity_kg), accepted_food_types = COALESCE(?, accepted_food_types),
       bio = COALESCE(?, bio) WHERE id = ?`,
      [name, phone, address, lat, lng, org_name, org_type, capacity_kg, acceptedTypes, bio, req.user.id]
    );

    const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    const { password_hash, ...user } = users[0];
    res.json(user);
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

export default router;
