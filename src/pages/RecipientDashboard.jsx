import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../utils/api';
import { getFoodEmoji, getFoodLabel, formatTimeRemaining, getUrgencyLevel, getUrgencyColor, formatDateTime, DONATION_STATUSES } from '../utils/helpers';
import { Package, Clock, MapPin, CheckCircle, Truck, Eye, Heart, Weight, Zap, User } from 'lucide-react';

export default function RecipientDashboard() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [donations, setDonations] = useState([]);
  const [stats, setStats] = useState(null);
  const [activeTab, setActiveTab] = useState('available');
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');

  const fetchData = async () => {
    try {
      const [listingsData, donationsData, statsData] = await Promise.all([
        api.getListings(),
        api.getDonations(),
        api.getOverview(),
      ]);
      setListings(listingsData);
      setDonations(donationsData);
      setStats(statsData);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleAccept = async (donationId) => {
    try {
      await api.acceptDonation(donationId);
      alert('Donation accepted! The donor has been notified.');
      fetchData();
    } catch (err) { alert(err.message); }
  };

  const handleUpdateStatus = async (donationId, status) => {
    try {
      await api.updateDonationStatus(donationId, status);
      fetchData();
    } catch (err) { alert(err.message); }
  };

  const filteredListings = filterType === 'all' ? listings : listings.filter(l => l.food_type === filterType);

  if (loading) return <div className="loading-page"><div className="loading-spinner"></div><p>Loading your dashboard...</p></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>NGO Dashboard</h1>
          <p>Welcome, {user?.org_name || user?.name}! Browse available food donations.</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid-stats">
        <div className="stats-card">
          <div className="stats-icon teal"><Package size={22} /></div>
          <div className="stats-info">
            <h4>Available Food</h4>
            <div className="stats-value">{listings.length}</div>
          </div>
        </div>
        <div className="stats-card">
          <div className="stats-icon green"><Heart size={22} /></div>
          <div className="stats-info">
            <h4>Received</h4>
            <div className="stats-value">{user?.total_kg_received || 0} kg</div>
          </div>
        </div>
        <div className="stats-card">
          <div className="stats-icon amber"><Truck size={22} /></div>
          <div className="stats-info">
            <h4>Pending</h4>
            <div className="stats-value">{donations.filter(d => ['matched', 'accepted', 'in_transit'].includes(d.status)).length}</div>
          </div>
        </div>
        <div className="stats-card">
          <div className="stats-icon blue"><CheckCircle size={22} /></div>
          <div className="stats-info">
            <h4>Completed</h4>
            <div className="stats-value">{donations.filter(d => d.status === 'delivered').length}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button className={`tab ${activeTab === 'available' ? 'active' : ''}`} onClick={() => setActiveTab('available')}>Available Food</button>
        <button className={`tab ${activeTab === 'incoming' ? 'active' : ''}`} onClick={() => setActiveTab('incoming')}>My Donations</button>
      </div>

      {/* Available Food */}
      {activeTab === 'available' && (
        <>
          <div className="filter-bar">
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>Filter:</span>
            {['all', 'cooked', 'bakery', 'produce', 'dairy', 'packaged', 'mixed'].map(type => (
              <button key={type} className={`filter-chip ${filterType === type ? 'active' : ''}`} onClick={() => setFilterType(type)}>
                {type === 'all' ? 'All' : getFoodEmoji(type) + ' ' + getFoodLabel(type)}
              </button>
            ))}
          </div>

          <div className="grid-cards">
            {filteredListings.length === 0 ? (
              <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
                <div className="empty-icon">🍽️</div>
                <h3>No Food Available</h3>
                <p>Check back soon — donors are actively posting surplus food.</p>
              </div>
            ) : filteredListings.map(listing => (
              <div key={listing.id} className="food-card">
                <div className="food-card-image">
                  <span className="food-emoji">{getFoodEmoji(listing.food_type)}</span>
                  <span className={`badge badge-${getUrgencyColor(getUrgencyLevel(listing.expiry_time))} urgency-badge`}>
                    <Clock size={12} /> {formatTimeRemaining(listing.expiry_time)}
                  </span>
                </div>
                <div className="food-card-body">
                  <div className="food-card-title">{listing.title}</div>
                  <div className="food-card-org">
                    <User size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                    {listing.donor_org || listing.donor_name}
                  </div>
                  {listing.description && (
                    <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '10px', lineHeight: 1.5 }}>
                      {listing.description.substring(0, 100)}{listing.description.length > 100 ? '...' : ''}
                    </p>
                  )}
                  <div className="food-card-meta">
                    <span className="badge badge-primary">{getFoodLabel(listing.food_type)}</span>
                    <span className="badge badge-gray"><Weight size={11} /> {listing.quantity_kg} kg</span>
                    {listing.quantity_servings && <span className="badge badge-accent">{listing.quantity_servings} servings</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Incoming Donations */}
      {activeTab === 'incoming' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {donations.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <h3>No Donations Yet</h3>
              <p>When donors match you with food, it will appear here.</p>
            </div>
          ) : donations.map(d => (
            <div key={d.id} className="match-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h4>{getFoodEmoji(d.food_type)} {d.listing_title}</h4>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    From: {d.donor_org || d.donor_name} • {d.quantity_kg} kg
                  </p>
                </div>
                <span className={`badge badge-${DONATION_STATUSES[d.status]?.color}`}>
                  {DONATION_STATUSES[d.status]?.icon} {DONATION_STATUSES[d.status]?.label}
                </span>
              </div>

              {/* Status Timeline */}
              <div className="status-timeline" style={{ marginTop: '16px' }}>
                {['matched', 'accepted', 'in_transit', 'delivered'].map((step, i) => {
                  const statusOrder = ['matched', 'accepted', 'in_transit', 'delivered'];
                  const currentIdx = statusOrder.indexOf(d.status);
                  const isCompleted = i <= currentIdx;
                  const isActive = i === currentIdx;
                  return (
                    <div key={step} className={`status-step ${isCompleted ? 'completed' : ''} ${isActive ? 'active' : ''}`}>
                      <div className="status-dot">
                        {isCompleted ? '✓' : i + 1}
                      </div>
                      <div className="status-label">{DONATION_STATUSES[step]?.label}</div>
                    </div>
                  );
                })}
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '12px' }}>
                {d.status === 'matched' && (
                  <button className="btn btn-primary btn-sm" onClick={() => handleAccept(d.id)}>
                    <CheckCircle size={14} /> Accept
                  </button>
                )}
                {d.status === 'accepted' && (
                  <button className="btn btn-accent btn-sm" onClick={() => handleUpdateStatus(d.id, 'in_transit')}>
                    <Truck size={14} /> Mark Picked Up
                  </button>
                )}
                {d.status === 'in_transit' && (
                  <button className="btn btn-primary btn-sm" onClick={() => handleUpdateStatus(d.id, 'delivered')}>
                    <CheckCircle size={14} /> Confirm Delivery
                  </button>
                )}
                {['matched', 'accepted'].includes(d.status) && (
                  <button className="btn btn-danger btn-sm" onClick={() => handleUpdateStatus(d.id, 'cancelled')}>Cancel</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
