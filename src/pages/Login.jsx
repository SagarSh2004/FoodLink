import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LogIn, Mail, Lock, ArrowRight } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(email, password);
      navigate(data.user.role === 'donor' ? '/donor' : '/recipient');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <Link to="/" className="navbar-brand" style={{ justifyContent: 'center', marginBottom: '20px' }}>
            <span style={{ fontSize: '2rem' }}>🍽️</span>
            <span>FoodLink</span>
          </Link>
          <h2>Welcome Back</h2>
          <p className="auth-subtitle">Sign in to continue making a difference</p>
        </div>

        {error && (
          <div style={{ padding: '10px 16px', background: 'var(--danger-light)', color: '#dc2626', borderRadius: 'var(--border-radius)', marginBottom: '16px', fontSize: '13px', fontWeight: 500 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
              <input
                type="email" className="form-input" placeholder="you@example.com"
                value={email} onChange={(e) => setEmail(e.target.value)} required
                style={{ paddingLeft: '36px' }}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
              <input
                type="password" className="form-input" placeholder="••••••••"
                value={password} onChange={(e) => setPassword(e.target.value)} required
                style={{ paddingLeft: '36px' }}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%', marginTop: '8px' }}>
            {loading ? 'Signing in...' : 'Sign In'} <ArrowRight size={18} />
          </button>
        </form>

        <div className="auth-divider">or</div>

        <p style={{ textAlign: 'center', fontSize: '14px', color: 'var(--text-muted)' }}>
          Don't have an account?{' '}
          <Link to="/register" style={{ fontWeight: 600 }}>Create one</Link>
        </p>

        <div style={{ marginTop: '20px', padding: '12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--border-radius)', fontSize: '12px', color: 'var(--text-muted)' }}>
          <strong>Demo Credentials:</strong><br />
          Donor: rajesh@restaurant.com / password123<br />
          NGO: anita@hopefoundation.org / password123
        </div>
      </div>
    </div>
  );
}
