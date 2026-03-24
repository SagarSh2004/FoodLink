import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const pool = mysql.createPool({
  host: process.env.DATABASE_HOST || 'localhost',
  user: process.env.DATABASE_USER || 'root',
  password: process.env.DATABASE_PASSWORD || '',
  database: process.env.DATABASE_NAME || 'foodlink',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export async function initDatabase() {
  const conn = await mysql.createConnection({
    host: process.env.DATABASE_HOST || 'localhost',
    user: process.env.DATABASE_USER || 'root',
    password: process.env.DATABASE_PASSWORD || '',
  });

  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DATABASE_NAME || 'foodlink'}\``);
  await conn.end();

  const db = await pool.getConnection();

  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role ENUM('donor', 'recipient', 'admin') NOT NULL DEFAULT 'donor',
      org_name VARCHAR(255),
      org_type VARCHAR(100),
      phone VARCHAR(20),
      address TEXT,
      lat DECIMAL(10, 8),
      lng DECIMAL(11, 8),
      capacity_kg DECIMAL(10, 2) DEFAULT 0,
      accepted_food_types JSON,
      avatar_url VARCHAR(500),
      bio TEXT,
      verified BOOLEAN DEFAULT FALSE,
      total_donations INT DEFAULT 0,
      total_kg_donated DECIMAL(10, 2) DEFAULT 0,
      total_kg_received DECIMAL(10, 2) DEFAULT 0,
      reliability_score DECIMAL(3, 2) DEFAULT 1.00,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS food_listings (
      id INT AUTO_INCREMENT PRIMARY KEY,
      donor_id INT NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      food_type ENUM('cooked', 'raw', 'packaged', 'bakery', 'dairy', 'produce', 'beverages', 'mixed') NOT NULL,
      quantity_kg DECIMAL(10, 2) NOT NULL,
      quantity_servings INT,
      pickup_address TEXT,
      pickup_instructions TEXT,
      lat DECIMAL(10, 8),
      lng DECIMAL(11, 8),
      expiry_time DATETIME NOT NULL,
      status ENUM('available', 'claimed', 'picked_up', 'delivered', 'expired', 'cancelled') DEFAULT 'available',
      image_url VARCHAR(500),
      is_perishable BOOLEAN DEFAULT TRUE,
      requires_refrigeration BOOLEAN DEFAULT FALSE,
      allergens JSON,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (donor_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS donations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      listing_id INT NOT NULL,
      donor_id INT NOT NULL,
      recipient_id INT NOT NULL,
      status ENUM('matched', 'accepted', 'in_transit', 'delivered', 'cancelled', 'expired') DEFAULT 'matched',
      match_score DECIMAL(5, 2),
      match_reasons JSON,
      distance_km DECIMAL(8, 2),
      matched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      accepted_at TIMESTAMP NULL,
      picked_up_at TIMESTAMP NULL,
      delivered_at TIMESTAMP NULL,
      notes TEXT,
      rating INT,
      feedback TEXT,
      FOREIGN KEY (listing_id) REFERENCES food_listings(id) ON DELETE CASCADE,
      FOREIGN KEY (donor_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      type ENUM('match', 'accepted', 'pickup', 'delivered', 'expired', 'system') NOT NULL,
      title VARCHAR(255) NOT NULL,
      message TEXT,
      related_id INT,
      is_read BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  db.release();
  console.log('✅ Database initialized successfully');
}

export default pool;
