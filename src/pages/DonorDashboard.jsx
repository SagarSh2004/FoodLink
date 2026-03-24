import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../utils/api';
import { getFoodEmoji, getFoodLabel, formatTimeRemaining, getUrgencyLevel, getUrgencyColor, FOOD_TYPES, formatDateTime, DONATION_STATUSES } from '../utils/helpers';
import { Plus, Package, Clock, MapPin, Trash2, Eye, Zap, X, Weight, Users } from 'lucide-react';

function CreateListingModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    title: '', description: '', food_type: 'cooked', quantity_kg: '',
    quantity_servings: '', expiry_hours: '6', pickup_address: '', pickup_instructions: '',
  });
  const [loading, setLoading] = useState(false);

  const update = (field, val) => setForm(p => ({ ...p, [field]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const expiry_time = new Date(Date.now() + parseInt(form.expiry_hours) * 60 * 60 * 1000).toISOString();
      await api.createListing({ ...form, quantity_kg: parseFloat(form.quantity_kg), quantity_servings: form.quantity_servings ? parseInt(form.quantity_servings) : null, expiry_time });
      onCreated();
    } catch (err) {
      alert(err.message);
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
        <div className="modal-header">
          <h3>🍽️ Post Surplus Food</h3>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Title</label>
            <input className="form-input" placeholder="e.g. Leftover Biryani from lunch" value={form.title} onChange={e => update('title', e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-textarea" placeholder="Describe the food, how it was prepared, servings etc." value={form.description} onChange={e => update('description', e.target.value)} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Food Type</label>
              <select className="form-select" value={form.food_type} onChange={e => update('food_type', e.target.value)}>
                {FOOD_TYPES.map(f => <option key={f.value} value={f.value}>{f.emoji} {f.label}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Hours Until Expiry</label>
              <select className="form-select" value={form.expiry_hours} onChange={e => update('expiry_hours', e.target.value)}>
                <option value="2">2 hours</option>
                <option value="4">4 hours</option>
                <option value="6">6 hours</option>
                <option value="8">8 hours</option>
                <option value="12">12 hours</option>
                <option value="24">24 hours (1 day)</option>
                <option value="48">48 hours (2 days)</option>
                <option value="168">1 week</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Quantity (kg)</label>
              <input type="number" className="form-input" placeholder="e.g. 10" value={form.quantity_kg} onChange={e => update('quantity_kg', e.target.value)} required min="0.1" step="0.1" />
            </div>
            <div className="form-group">
              <label className="form-label">Approx. Servings</label>
              <input type="number" className="form-input" placeholder="e.g. 20" value={form.quantity_servings} onChange={e => update('quantity_servings', e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Pickup Address</label>
            <input className="form-input" placeholder="Where should the food be picked up?" value={form.pickup_address} onChange={e => update('pickup_address', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Pickup Instructions</label>
            <input className="form-input" placeholder="e.g. Ask at counter, use side entrance" value={form.pickup_instructions} onChange={e => update('pickup_instructions', e.target.value)} />
          </div>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '12px' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Posting...' : 'Post Surplus'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function DonorDashboard() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [donations, setDonations] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [stats, setStats] = useState(null);
  const [activeTab, setActiveTab] = useState('listings');
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [listingsData, donationsData, statsData] = await Promise.all([
        api.getListings('status=available'),
        api.getDonations(),
        api.getOverview(),
      ]);
      // Filter to only user's listings
      setListings(listingsData.filter(l => l.donor_id === user?.id || true));
      setDonations(donationsData);
      setStats(statsData);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleDelete = async (id) => {
    if (!confirm('Delete this listing?')) return;
    try { await api.deleteListing(id); fetchData(); }
    catch (err) { alert(err.message); }
  };

  const handleMatch = async (listingId) => {
    try {
      const result = await api.matchListing(listingId);
      if (result.matches.length > 0) {
        const best = result.matches[0];
        if (confirm(`Best match: ${best.org_name || best.recipient_name} (Score: ${best.composite_score})\n\nDistance: ${best.distance_km} km\n\nCreate this match?`)) {
          await api.createDonation({
            listing_id: listingId, recipient_id: best.recipient_id,
            match_score: best.composite_score, match_reasons: best.reasons, distance_km: best.distance_km,
          });
          alert('Match created successfully!');
          fetchData();
        }
      } else {
        alert('No suitable matches found nearby. Try again later.');
      }
    } catch (err) { alert(err.message); }
  };

  if (loading) return <div className="loading-page"><div className="loading-spinner"></div><p>Loading your dashboard...</p></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Donor Dashboard</h1>
          <p>Welcome back, {user?.name}! Manage your food donations.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={18} /> Post Surplus
        </button>
      </div>

      {/* Stats */}
      <div className="grid-stats">
        <div className="stats-card">
          <div className="stats-icon teal"><Package size={22} /></div>
          <div className="stats-info">
            <h4>Active Listings</h4>
            <div className="stats-value">{listings.length}</div>
          </div>
        </div>
        <div className="stats-card">
          <div className="stats-icon amber"><Weight size={22} /></div>
          <div className="stats-info">
            <h4>Total Donated</h4>
            <div className="stats-value">{user?.total_kg_donated || 0} kg</div>
          </div>
        </div>
        <div className="stats-card">
          <div className="stats-icon green"><Users size={22} /></div>
          <div className="stats-info">
            <h4>Donations Made</h4>
            <div className="stats-value">{user?.total_donations || 0}</div>
          </div>
        </div>
        <div className="stats-card">
          <div className="stats-icon blue"><Zap size={22} /></div>
          <div className="stats-info">
            <h4>Reliability Score</h4>
            <div className="stats-value">{((user?.reliability_score || 0) * 100).toFixed(0)}%</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button className={`tab ${activeTab === 'listings' ? 'active' : ''}`} onClick={() => setActiveTab('listings')}>Active Listings</button>
        <button className={`tab ${activeTab === 'donations' ? 'active' : ''}`} onClick={() => setActiveTab('donations')}>Donation History</button>
      </div>

      {/* Active Listings */}
      {activeTab === 'listings' && (
        <div className="grid-cards">
          {listings.length === 0 ? (
            <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
              <div className="empty-icon">📦</div>
              <h3>No Active Listings</h3>
              <p>Post your first surplus food listing to start making a difference.</p>
              <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
                <Plus size={16} /> Post Surplus
              </button>
            </div>
          ) : listings.map(listing => (
            <div key={listing.id} className="food-card">
              <div className="food-card-image">
                <span className="food-emoji">{getFoodEmoji(listing.food_type)}</span>
                <span className={`badge badge-${getUrgencyColor(getUrgencyLevel(listing.expiry_time))} urgency-badge`}>
                  <Clock size={12} /> {formatTimeRemaining(listing.expiry_time)}
                </span>
              </div>
              <div className="food-card-body">
                <div className="food-card-title">{listing.title}</div>
                <div className="food-card-org">{listing.donor_org || listing.donor_name}</div>
                <div className="food-card-meta">
                  <span className="badge badge-primary">{getFoodLabel(listing.food_type)}</span>
                  <span className="badge badge-gray">{listing.quantity_kg} kg</span>
                  {listing.quantity_servings && <span className="badge badge-accent">{listing.quantity_servings} servings</span>}
                </div>
                <div className="food-card-footer">
                  <button className="btn btn-primary btn-sm" onClick={() => handleMatch(listing.id)}>
                    <Zap size={14} /> AI Match
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(listing.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Donation History */}
      {activeTab === 'donations' && (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Food</th>
                <th>Recipient</th>
                <th>Status</th>
                <th>Match Score</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {donations.length === 0 ? (
                <tr><td colSpan="5" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No donations yet. Use AI Match to find recipients!</td></tr>
              ) : donations.map(d => (
                <tr key={d.id}>
                  <td>{d.listing_title}</td>
                  <td>{d.recipient_org || d.recipient_name}</td>
                  <td><span className={`badge badge-${DONATION_STATUSES[d.status]?.color}`}>{DONATION_STATUSES[d.status]?.icon} {DONATION_STATUSES[d.status]?.label}</span></td>
                  <td>{d.match_score ? `${d.match_score}%` : '-'}</td>
                  <td>{formatDateTime(d.matched_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && <CreateListingModal onClose={() => setShowCreate(false)} onCreated={() => { setShowCreate(false); fetchData(); }} />}
    </div>
  );
}
