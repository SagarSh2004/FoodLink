export const FOOD_TYPES = [
  { value: 'cooked', label: 'Cooked Food', emoji: '🍛' },
  { value: 'raw', label: 'Raw Ingredients', emoji: '🥬' },
  { value: 'packaged', label: 'Packaged Food', emoji: '📦' },
  { value: 'bakery', label: 'Bakery Items', emoji: '🍞' },
  { value: 'dairy', label: 'Dairy Products', emoji: '🥛' },
  { value: 'produce', label: 'Fresh Produce', emoji: '🍎' },
  { value: 'beverages', label: 'Beverages', emoji: '🥤' },
  { value: 'mixed', label: 'Mixed/Assorted', emoji: '🍱' },
];

export const DONATION_STATUSES = {
  matched: { label: 'Matched', color: 'info', icon: '🔗' },
  accepted: { label: 'Accepted', color: 'primary', icon: '✅' },
  in_transit: { label: 'In Transit', color: 'warning', icon: '🚚' },
  delivered: { label: 'Delivered', color: 'success', icon: '📦' },
  cancelled: { label: 'Cancelled', color: 'danger', icon: '❌' },
  expired: { label: 'Expired', color: 'gray', icon: '⏰' },
};

export const LISTING_STATUSES = {
  available: { label: 'Available', color: 'success' },
  claimed: { label: 'Claimed', color: 'info' },
  picked_up: { label: 'Picked Up', color: 'warning' },
  delivered: { label: 'Delivered', color: 'primary' },
  expired: { label: 'Expired', color: 'gray' },
  cancelled: { label: 'Cancelled', color: 'danger' },
};

export function getFoodEmoji(type) {
  const food = FOOD_TYPES.find(f => f.value === type);
  return food ? food.emoji : '🍽️';
}

export function getFoodLabel(type) {
  const food = FOOD_TYPES.find(f => f.value === type);
  return food ? food.label : type;
}

export function formatTimeRemaining(expiryTime) {
  const now = new Date();
  const expiry = new Date(expiryTime);
  const diff = expiry - now;
  
  if (diff <= 0) return 'Expired';
  
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  if (hours > 48) return `${Math.floor(hours / 24)} days left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${minutes}m left`;
}

export function getUrgencyLevel(expiryTime) {
  const now = new Date();
  const expiry = new Date(expiryTime);
  const hours = (expiry - now) / (1000 * 60 * 60);
  
  if (hours <= 0) return 'expired';
  if (hours <= 3) return 'critical';
  if (hours <= 8) return 'high';
  if (hours <= 24) return 'medium';
  return 'low';
}

export function getUrgencyColor(level) {
  switch (level) {
    case 'critical': return 'danger';
    case 'high': return 'warning';
    case 'medium': return 'accent';
    case 'low': return 'success';
    default: return 'gray';
  }
}

export function formatDate(date) {
  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(date) {
  return new Date(date).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num?.toString() || '0';
}
