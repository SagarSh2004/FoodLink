/**
 * AI-Powered Food Surplus Matching Engine
 * 
 * Multi-factor scoring algorithm that considers:
 * 1. Proximity (35%) - Haversine distance between donor and recipient
 * 2. Food Type Preference (20%) - Match food type with recipient preferences
 * 3. Urgency (25%) - Time until expiry
 * 4. Capacity Match (10%) - Quantity vs recipient capacity
 * 5. Reliability (10%) - Historical completion rate
 */

// Haversine formula for distance calculation
export function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

// Scoring weights
const WEIGHTS = {
  proximity: 0.35,
  foodType: 0.20,
  urgency: 0.25,
  capacity: 0.10,
  reliability: 0.10,
};

/**
 * Calculate proximity score (0-100)
 * Closer = higher score. Max useful distance is 25km.
 */
function proximityScore(distanceKm) {
  const maxDistance = 25;
  if (distanceKm >= maxDistance) return 0;
  return Math.round((1 - distanceKm / maxDistance) * 100);
}

/**
 * Calculate food type compatibility score (0-100)
 */
function foodTypeScore(listingFoodType, recipientAcceptedTypes) {
  if (!recipientAcceptedTypes || recipientAcceptedTypes.length === 0) return 80;
  
  let parsed = recipientAcceptedTypes;
  if (typeof parsed === 'string') {
    try { parsed = JSON.parse(parsed); } catch { return 50; }
  }
  
  if (parsed.includes('all') || parsed.includes('mixed')) return 100;
  if (parsed.includes(listingFoodType)) return 100;
  
  // Partial matches
  const related = {
    cooked: ['mixed'],
    raw: ['produce', 'mixed'],
    packaged: ['mixed'],
    bakery: ['packaged', 'mixed'],
    dairy: ['raw', 'mixed'],
    produce: ['raw', 'mixed'],
    beverages: ['packaged', 'mixed'],
    mixed: ['cooked', 'raw', 'packaged', 'bakery', 'dairy', 'produce', 'beverages'],
  };
  
  const relatedTypes = related[listingFoodType] || [];
  const hasRelated = parsed.some(t => relatedTypes.includes(t));
  return hasRelated ? 60 : 20;
}

/**
 * Calculate urgency score (0-100)
 * More urgent (closer to expiry) = higher priority
 */
function urgencyScore(expiryTime) {
  const now = new Date();
  const expiry = new Date(expiryTime);
  const hoursRemaining = (expiry - now) / (1000 * 60 * 60);
  
  if (hoursRemaining <= 0) return 0; // Already expired
  if (hoursRemaining <= 2) return 100; // Critical urgency
  if (hoursRemaining <= 6) return 85;
  if (hoursRemaining <= 12) return 70;
  if (hoursRemaining <= 24) return 55;
  if (hoursRemaining <= 48) return 40;
  return 25;
}

/**
 * Calculate capacity matching score (0-100)
 */
function capacityScore(listingKg, recipientCapacityKg) {
  if (!recipientCapacityKg || recipientCapacityKg <= 0) return 70;
  
  const ratio = listingKg / recipientCapacityKg;
  if (ratio <= 1) return 100; // Fits within capacity
  if (ratio <= 1.5) return 70;
  if (ratio <= 2) return 40;
  return 20;
}

/**
 * Calculate reliability score (0-100)
 */
function reliabilityScore(recipientReliability) {
  return Math.round((recipientReliability || 0.8) * 100);
}

/**
 * Generate match explanation text
 */
function generateMatchReasons(scores, distanceKm) {
  const reasons = [];
  
  if (scores.proximity >= 80) reasons.push(`Excellent proximity (${distanceKm.toFixed(1)} km away)`);
  else if (scores.proximity >= 50) reasons.push(`Reasonable distance (${distanceKm.toFixed(1)} km away)`);
  else reasons.push(`Moderate distance (${distanceKm.toFixed(1)} km away)`);
  
  if (scores.foodType >= 80) reasons.push('Food type matches perfectly');
  else if (scores.foodType >= 50) reasons.push('Food type is compatible');
  
  if (scores.urgency >= 80) reasons.push('High urgency - food expiring soon');
  else if (scores.urgency >= 50) reasons.push('Moderate urgency');
  
  if (scores.capacity >= 80) reasons.push('Quantity fits recipient capacity well');
  
  if (scores.reliability >= 90) reasons.push('High reliability recipient');
  
  return reasons;
}

/**
 * Main matching function
 * Takes a food listing and a list of potential recipients
 * Returns ranked matches with scores and explanations
 */
export function findBestMatches(listing, recipients, limit = 10) {
  const matches = [];
  
  for (const recipient of recipients) {
    if (!recipient.lat || !recipient.lng || !listing.lat || !listing.lng) continue;
    
    const distanceKm = haversineDistance(
      parseFloat(listing.lat), parseFloat(listing.lng),
      parseFloat(recipient.lat), parseFloat(recipient.lng)
    );
    
    // Skip if too far away (> 30km)
    if (distanceKm > 30) continue;
    
    const scores = {
      proximity: proximityScore(distanceKm),
      foodType: foodTypeScore(listing.food_type, recipient.accepted_food_types),
      urgency: urgencyScore(listing.expiry_time),
      capacity: capacityScore(listing.quantity_kg, recipient.capacity_kg),
      reliability: reliabilityScore(recipient.reliability_score),
    };
    
    // Weighted composite score
    const compositeScore = 
      scores.proximity * WEIGHTS.proximity +
      scores.foodType * WEIGHTS.foodType +
      scores.urgency * WEIGHTS.urgency +
      scores.capacity * WEIGHTS.capacity +
      scores.reliability * WEIGHTS.reliability;
    
    const reasons = generateMatchReasons(scores, distanceKm);
    
    matches.push({
      recipient_id: recipient.id,
      recipient_name: recipient.name,
      org_name: recipient.org_name,
      recipient_address: recipient.address,
      recipient_lat: recipient.lat,
      recipient_lng: recipient.lng,
      recipient_phone: recipient.phone,
      distance_km: Math.round(distanceKm * 100) / 100,
      composite_score: Math.round(compositeScore * 100) / 100,
      scores,
      reasons,
    });
  }
  
  // Sort by composite score descending
  matches.sort((a, b) => b.composite_score - a.composite_score);
  
  return matches.slice(0, limit);
}

/**
 * Suggest optimal pickup route for multiple donations
 * Uses nearest-neighbor heuristic for TSP approximation
 */
export function suggestPickupRoute(startLat, startLng, pickupPoints) {
  if (pickupPoints.length <= 1) return pickupPoints;
  
  const unvisited = [...pickupPoints];
  const route = [];
  let currentLat = startLat;
  let currentLng = startLng;
  
  while (unvisited.length > 0) {
    let nearestIdx = 0;
    let nearestDist = Infinity;
    
    for (let i = 0; i < unvisited.length; i++) {
      const dist = haversineDistance(currentLat, currentLng, unvisited[i].lat, unvisited[i].lng);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestIdx = i;
      }
    }
    
    const nearest = unvisited.splice(nearestIdx, 1)[0];
    route.push({ ...nearest, distanceFromPrev: Math.round(nearestDist * 100) / 100 });
    currentLat = nearest.lat;
    currentLng = nearest.lng;
  }
  
  return route;
}
