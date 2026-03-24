const API_BASE = '/api';

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('foodlink_token');
  
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, config);
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }
  
  return response.json();
}

export const api = {
  // Auth
  login: (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  getProfile: () => request('/auth/me'),
  updateProfile: (data) => request('/auth/me', { method: 'PUT', body: JSON.stringify(data) }),

  // Listings
  getListings: (params = '') => request(`/listings${params ? '?' + params : ''}`),
  getListing: (id) => request(`/listings/${id}`),
  createListing: (data) => request('/listings', { method: 'POST', body: JSON.stringify(data) }),
  updateListing: (id, data) => request(`/listings/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteListing: (id) => request(`/listings/${id}`, { method: 'DELETE' }),

  // Donations
  matchListing: (listingId) => request(`/donations/match/${listingId}`, { method: 'POST' }),
  createDonation: (data) => request('/donations/create', { method: 'POST', body: JSON.stringify(data) }),
  acceptDonation: (id) => request(`/donations/accept/${id}`, { method: 'POST' }),
  updateDonationStatus: (id, status) => request(`/donations/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  getDonations: (params = '') => request(`/donations${params ? '?' + params : ''}`),
  getNotifications: () => request('/donations/notifications'),
  markNotificationRead: (id) => request(`/donations/notifications/${id}/read`, { method: 'PUT' }),

  // Analytics
  getOverview: () => request('/analytics/overview'),
  getTrends: () => request('/analytics/trends'),
  getImpact: () => request('/analytics/impact'),
  getLeaderboard: () => request('/analytics/leaderboard'),
};

export default api;
