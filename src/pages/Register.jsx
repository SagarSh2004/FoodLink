import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserPlus, Mail, Lock, User, Phone, MapPin, Building2, ArrowRight } from 'lucide-react';

export default function Register() {
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', role: 'donor',
    org_name: '', phone: '', address: '', lat: '', lng: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const update = (field, value) => setFormData(prev => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      // Default Bangalore coordinates if not provided
      const data = {
        ...formData,
        lat: formData.lat || (12.9 + Math.random() * 0.15),
        lng: formData.lng || (77.5 + Math.random() * 0.3),
      };
      const result = await register(data);
      navigate(result.user.role === 'donor' ? '/donor' : '/recipient');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: '520px' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <Link to="/" className="navbar-brand" style={{ justifyContent: 'center', marginBottom: '20px' }}>
            <span style={{ fontSize: '2rem' }}>🍽️</span>
            <span>FoodLink</span>
          </Link>
          <h2>Join FoodLink</h2>
          <p className="auth-subtitle">Start making a difference today</p>
        </div>

        {error && (
          <div style={{ padding: '10px 16px', background: 'var(--danger-light)', color: '#dc2626', borderRadius: 'var(--border-radius)', marginBottom: '16px', fontSize: '13px', fontWeight: 500 }}>
            {error}
          </div>
        )}

        <div className="role-selector">
          <div className={`role-option ${formData.role === 'donor' ? 'selected' : ''}`} onClick={() => update('role', 'donor')}>
            <div className="role-icon">🏪</div>
            <div className="role-label">Food Donor</div>
            <div className="role-desc">Restaurant, store, caterer</div>
          </div>
          <div className={`role-option ${formData.role === 'recipient' ? 'selected' : ''}`} onClick={() => update('role', 'recipient')}>
            <div className="role-icon">🤝</div>
            <div className="role-label">NGO / Recipient</div>
            <div className="role-desc">Charity, shelter, food bank</div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input type="text" className="form-input" placeholder="Your name" value={formData.name}
                onChange={(e) => update('name', e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Organization</label>
              <input type="text" className="form-input" placeholder="Organization name" value={formData.org_name}
                onChange={(e) => update('org_name', e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" className="form-input" placeholder="you@example.com" value={formData.email}
              onChange={(e) => update('email', e.target.value)} required />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input type="password" className="form-input" placeholder="Min. 6 characters" value={formData.password}
              onChange={(e) => update('password', e.target.value)} required minLength={6} />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input type="tel" className="form-input" placeholder="Phone number" value={formData.phone}
                onChange={(e) => update('phone', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input type="text" className="form-input" placeholder="Street address" value={formData.address}
                onChange={(e) => update('address', e.target.value)} />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%', marginTop: '8px' }}>
            {loading ? 'Creating account...' : 'Create Account'} <ArrowRight size={18} />
          </button>
        </form>

        <div className="auth-divider">or</div>

        <p style={{ textAlign: 'center', fontSize: '14px', color: 'var(--text-muted)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ fontWeight: 600 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
