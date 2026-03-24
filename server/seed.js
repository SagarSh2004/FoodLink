import pool from './db.js';
import { initDatabase } from './db.js';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
dotenv.config();

// Seed data for demo purposes
async function seed() {
  await initDatabase();

  console.log('🌱 Seeding demo data...');

  const passwordHash = await bcrypt.hash('password123', 12);

  // Seed donors
  const donors = [
    { name: 'Rajesh Kumar', email: 'rajesh@restaurant.com', org_name: 'Spice Garden Restaurant', org_type: 'Restaurant', phone: '9876543210', address: 'MG Road, Bangalore', lat: 12.9716, lng: 77.5946, bio: 'Family restaurant serving authentic Indian cuisine for 15 years.' },
    { name: 'Priya Sharma', email: 'priya@bakery.com', org_name: 'Sweet Delights Bakery', org_type: 'Bakery', phone: '9876543211', address: 'Indiranagar, Bangalore', lat: 12.9784, lng: 77.6408, bio: 'Artisan bakery with fresh bread and pastries made daily.' },
    { name: 'Amit Patel', email: 'amit@grocery.com', org_name: 'Fresh Mart Groceries', org_type: 'Grocery Store', phone: '9876543212', address: 'Koramangala, Bangalore', lat: 12.9352, lng: 77.6245, bio: 'Organic grocery store committed to reducing food waste.' },
    { name: 'Sneha Reddy', email: 'sneha@caterer.com', org_name: 'Royal Caterers', org_type: 'Caterer', phone: '9876543213', address: 'HSR Layout, Bangalore', lat: 12.9121, lng: 77.6446, bio: 'Premium catering services for weddings and corporate events.' },
    { name: 'Vikram Singh', email: 'vikram@hotel.com', org_name: 'Grand Palace Hotel', org_type: 'Hotel', phone: '9876543214', address: 'Whitefield, Bangalore', lat: 12.9698, lng: 77.7500, bio: 'Five-star hotel with multiple dining options.' },
  ];

  for (const donor of donors) {
    try {
      await pool.query(
        `INSERT INTO users (name, email, password_hash, role, org_name, org_type, phone, address, lat, lng, bio, verified, total_donations, total_kg_donated, reliability_score)
         VALUES (?, ?, ?, 'donor', ?, ?, ?, ?, ?, ?, ?, TRUE, ?, ?, ?)`,
        [donor.name, donor.email, passwordHash, donor.org_name, donor.org_type, donor.phone, donor.address, donor.lat, donor.lng, donor.bio,
         Math.floor(Math.random() * 50) + 10, Math.floor(Math.random() * 500) + 100, (0.85 + Math.random() * 0.15).toFixed(2)]
      );
    } catch (e) {
      if (e.code !== 'ER_DUP_ENTRY') throw e;
    }
  }

  // Seed recipients (NGOs)
  const recipients = [
    { name: 'Anita Deshmukh', email: 'anita@hopefoundation.org', org_name: 'Hope Foundation', org_type: 'NGO', phone: '9876543220', address: 'Jayanagar, Bangalore', lat: 12.9250, lng: 77.5938, capacity_kg: 200, accepted_food_types: JSON.stringify(['cooked', 'packaged', 'bakery', 'mixed']), bio: 'Providing meals to underprivileged children since 2005.' },
    { name: 'Mohammed Ali', email: 'ali@feedinghands.org', org_name: 'Feeding Hands Trust', org_type: 'NGO', phone: '9876543221', address: 'Majestic, Bangalore', lat: 12.9611, lng: 77.5711, capacity_kg: 300, accepted_food_types: JSON.stringify(['cooked', 'raw', 'produce', 'mixed']), bio: 'Community kitchen serving 500+ meals daily to homeless individuals.' },
    { name: 'Lakshmi Narayan', email: 'lakshmi@annadata.org', org_name: 'Annadata Seva', org_type: 'NGO', phone: '9876543222', address: 'BTM Layout, Bangalore', lat: 12.9166, lng: 77.6101, capacity_kg: 150, accepted_food_types: JSON.stringify(['cooked', 'packaged', 'dairy', 'mixed']), bio: 'Distributing food to elderly and disabled individuals in South Bangalore.' },
    { name: 'Suresh Gupta', email: 'suresh@mealsonwheels.org', org_name: 'Meals on Wheels India', org_type: 'NGO', phone: '9876543223', address: 'Electronic City, Bangalore', lat: 12.8440, lng: 77.6765, capacity_kg: 500, accepted_food_types: JSON.stringify(['all']), bio: 'Mobile food distribution reaching 20+ locations daily.' },
    { name: 'Kavitha Rao', email: 'kavitha@shelter.org', org_name: 'City Night Shelter', org_type: 'Shelter', phone: '9876543224', address: 'Shivajinagar, Bangalore', lat: 12.9850, lng: 77.6050, capacity_kg: 100, accepted_food_types: JSON.stringify(['cooked', 'packaged', 'beverages']), bio: 'Night shelter providing food and bed for 200 homeless people.' },
    { name: 'Deepa Krishnan', email: 'deepa@foodbank.org', org_name: 'Bangalore Food Bank', org_type: 'Food Bank', phone: '9876543225', address: 'Malleshwaram, Bangalore', lat: 12.9970, lng: 77.5700, capacity_kg: 1000, accepted_food_types: JSON.stringify(['all']), bio: 'Largest food bank in Bangalore with cold storage facilities.' },
  ];

  for (const recip of recipients) {
    try {
      await pool.query(
        `INSERT INTO users (name, email, password_hash, role, org_name, org_type, phone, address, lat, lng, capacity_kg, accepted_food_types, bio, verified, total_kg_received, reliability_score)
         VALUES (?, ?, ?, 'recipient', ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE, ?, ?)`,
        [recip.name, recip.email, passwordHash, recip.org_name, recip.org_type, recip.phone, recip.address, recip.lat, recip.lng, recip.capacity_kg, recip.accepted_food_types, recip.bio,
         Math.floor(Math.random() * 300) + 50, (0.8 + Math.random() * 0.2).toFixed(2)]
      );
    } catch (e) {
      if (e.code !== 'ER_DUP_ENTRY') throw e;
    }
  }

  // Seed food listings
  const foodTypes = ['cooked', 'raw', 'packaged', 'bakery', 'dairy', 'produce', 'beverages', 'mixed'];
  const listings = [
    { donor_email: 'rajesh@restaurant.com', title: 'Leftover Biryani & Curry', description: 'Fresh biryani and dal curry from lunch service. Enough for 40 people.', food_type: 'cooked', quantity_kg: 20, quantity_servings: 40, expiry_hours: 6 },
    { donor_email: 'rajesh@restaurant.com', title: 'Tandoori Roti & Naan', description: 'Assorted breads from dinner preparation.', food_type: 'cooked', quantity_kg: 8, quantity_servings: 50, expiry_hours: 8 },
    { donor_email: 'priya@bakery.com', title: 'Assorted Pastries & Bread', description: 'Day-end surplus pastries, croissants, and whole wheat bread.', food_type: 'bakery', quantity_kg: 12, quantity_servings: 30, expiry_hours: 18 },
    { donor_email: 'priya@bakery.com', title: 'Fresh Cake Slices', description: 'Various cake flavors from today\'s batch.', food_type: 'bakery', quantity_kg: 5, quantity_servings: 20, expiry_hours: 24 },
    { donor_email: 'amit@grocery.com', title: 'Fresh Vegetables Near Expiry', description: 'Tomatoes, onions, potatoes, and green beans approaching sell-by date.', food_type: 'produce', quantity_kg: 50, quantity_servings: null, expiry_hours: 48 },
    { donor_email: 'amit@grocery.com', title: 'Dairy Products — Milk & Yogurt', description: 'Packaged milk and yogurt nearing best-before date.', food_type: 'dairy', quantity_kg: 25, quantity_servings: null, expiry_hours: 36 },
    { donor_email: 'sneha@caterer.com', title: 'Wedding Banquet Surplus', description: 'Full multi-course meals from a wedding — rice, paneer, dal, dessert.', food_type: 'cooked', quantity_kg: 100, quantity_servings: 200, expiry_hours: 4 },
    { donor_email: 'vikram@hotel.com', title: 'Breakfast Buffet Leftovers', description: 'Continental and Indian breakfast items — idli, dosa batter, bread, fruits.', food_type: 'mixed', quantity_kg: 30, quantity_servings: 60, expiry_hours: 5 },
    { donor_email: 'amit@grocery.com', title: 'Packaged Snacks Bundle', description: 'Chips, biscuits, and dry snacks past promotional period.', food_type: 'packaged', quantity_kg: 15, quantity_servings: null, expiry_hours: 720 },
    { donor_email: 'vikram@hotel.com', title: 'Lunch Buffet Surplus', description: 'Rice, Dal, Vegetable Curry, and Paneer Tikka from lunch service.', food_type: 'cooked', quantity_kg: 45, quantity_servings: 90, expiry_hours: 6 },
  ];

  for (const listing of listings) {
    try {
      const [donor] = await pool.query('SELECT id, lat, lng FROM users WHERE email = ?', [listing.donor_email]);
      if (donor.length === 0) continue;

      const expiryTime = new Date(Date.now() + listing.expiry_hours * 60 * 60 * 1000);
      // Slight random offset to lat/lng for variety
      const lat = parseFloat(donor[0].lat) + (Math.random() - 0.5) * 0.01;
      const lng = parseFloat(donor[0].lng) + (Math.random() - 0.5) * 0.01;

      await pool.query(
        `INSERT INTO food_listings (donor_id, title, description, food_type, quantity_kg, quantity_servings, lat, lng, expiry_time, status, pickup_address)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', ?)`,
        [donor[0].id, listing.title, listing.description, listing.food_type, listing.quantity_kg, listing.quantity_servings, lat, lng, expiryTime, 'Near the main entrance']
      );
    } catch (e) {
      console.log('Listing insert skipped:', e.message);
    }
  }

  // Seed some completed donations for analytics
  const [allDonors] = await pool.query('SELECT id FROM users WHERE role = "donor"');
  const [allRecipients] = await pool.query('SELECT id FROM users WHERE role = "recipient"');
  const [allListings] = await pool.query('SELECT id, donor_id, quantity_kg FROM food_listings');

  // Create some historical completed donations
  for (let i = 0; i < Math.min(5, allListings.length); i++) {
    const listing = allListings[i];
    const recipIdx = i % allRecipients.length;
    
    try {
      const daysAgo = Math.floor(Math.random() * 28) + 1;
      const matchedAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
      const deliveredAt = new Date(matchedAt.getTime() + (2 + Math.random() * 4) * 60 * 60 * 1000);
      
      await pool.query(
        `INSERT INTO donations (listing_id, donor_id, recipient_id, status, match_score, distance_km, matched_at, accepted_at, picked_up_at, delivered_at)
         VALUES (?, ?, ?, 'delivered', ?, ?, ?, ?, ?, ?)`,
        [listing.id, listing.donor_id, allRecipients[recipIdx].id, 
         70 + Math.random() * 25, 2 + Math.random() * 10,
         matchedAt, new Date(matchedAt.getTime() + 30 * 60000), new Date(matchedAt.getTime() + 60 * 60000), deliveredAt]
      );
    } catch (e) {
      console.log('Donation seed skipped:', e.message);
    }
  }

  console.log('✅ Seed data inserted successfully!');
  console.log(`   - ${donors.length} donors`);
  console.log(`   - ${recipients.length} recipients`);
  console.log(`   - ${listings.length} food listings`);
  console.log(`   - 5 historical donations`);
  console.log('\n📋 Demo credentials: any email above / password123');
  
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
