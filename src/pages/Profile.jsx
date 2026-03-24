import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../utils/api';
import { User, Mail, Phone, MapPin, Building2, Save, Shield, Star } from 'lucide-react';

export default function Profile() {
  const { user, updateUser, logout } = useAuth();
  const [form, setForm] = useState({
    name: '', phone: '', address: '', org_name: '', bio: '',
    capacity_kg: '', lat: '', lng: '',
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '', phone: user.phone || '', address: user.address || '',
        org_name: user.org_name || '', bio: user.bio || '',
        capacity_kg: user.capacity_kg || '', lat: user.lat || '', lng: user.lng || '',
      });
    }
  }, [user]);

  const update = (field, val) => setForm(p => ({ ...p, [field]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.updateProfile(form);
      updateUser(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) { alert(err.message); }
    setSaving(false);
  };

  if (!user) return null;

  return (
    <div style={{ maxWidth: '700px' }}>
      <div className="page-header">
        <div>
          <h1>Profile Settings</h1>
          <p>Manage your account information and preferences</p>
        </div>
      </div>

      {/* Profile Header Card */}
      <div className="card" style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
        <div className="user-avatar" style={{ width: '72px', height: '72px', fontSize: '1.5rem' }}>
          {user.name?.charAt(0)?.toUpperCase()}
        </div>
        <div>
          <h3>{user.name}</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Mail size={14} /> {user.email}
          </p>
          <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
            <span className="badge badge-primary">{user.role === 'donor' ? '🏪 Donor' : '🤝 Recipient'}</span>
            {user.verified && <span className="badge badge-success"><Shield size={12} /> Verified</span>}
            <span className="badge badge-accent"><Star size={12} /> {((user.reliability_score || 0) * 100).toFixed(0)}%</span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid-stats" style={{ marginBottom: '24px' }}>
        {user.role === 'donor' ? (
          <>
            <div className="stats-card">
              <div className="stats-info">
                <h4>Total Donations</h4>
                <div className="stats-value">{user.total_donations || 0}</div>
              </div>
            </div>
            <div className="stats-card">
              <div className="stats-info">
                <h4>Kg Donated</h4>
                <div className="stats-value">{user.total_kg_donated || 0}</div>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="stats-card">
              <div className="stats-info">
                <h4>Kg Received</h4>
                <div className="stats-value">{user.total_kg_received || 0}</div>
              </div>
            </div>
            <div className="stats-card">
              <div className="stats-info">
                <h4>Capacity</h4>
                <div className="stats-value">{user.capacity_kg || 0} kg</div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Edit Form */}
      <div className="card">
        <h3 style={{ marginBottom: '20px' }}>Edit Profile</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" value={form.name} onChange={e => update('name', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Organization</label>
              <input className="form-input" value={form.org_name} onChange={e => update('org_name', e.target.value)} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input className="form-input" value={form.phone} onChange={e => update('phone', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input className="form-input" value={form.address} onChange={e => update('address', e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Bio</label>
            <textarea className="form-textarea" value={form.bio} onChange={e => update('bio', e.target.value)} placeholder="Tell us about your organization..." />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Latitude</label>
              <input type="number" step="any" className="form-input" value={form.lat} onChange={e => update('lat', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Longitude</label>
              <input type="number" step="any" className="form-input" value={form.lng} onChange={e => update('lng', e.target.value)} />
            </div>
          </div>

          {user.role === 'recipient' && (
            <div className="form-group">
              <label className="form-label">Capacity (kg per day)</label>
              <input type="number" className="form-input" value={form.capacity_kg} onChange={e => update('capacity_kg', e.target.value)} />
            </div>
          )}

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'space-between', marginTop: '12px' }}>
            <button type="button" className="btn btn-danger" onClick={logout}>Log Out</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} /> {saving ? 'Saving...' : saved ? '✓ Saved!' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
