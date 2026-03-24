import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../utils/api';
import { MapPin, Zap, BarChart3, Heart, ArrowRight, Users, Leaf, TrendingUp, ChevronRight, Utensils, Truck, CheckCircle } from 'lucide-react';

export default function Landing() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.getOverview().then(setStats).catch(() => {});
  }, []);

  return (
    <div className="landing-page" style={{ paddingTop: 0 }}>
      {/* Navbar */}
      <nav className="navbar">
        <Link to="/" className="navbar-brand">
          <span style={{ fontSize: '1.6rem' }}>🍽️</span>
          <span>FoodLink</span>
        </Link>
        <div className="navbar-actions" style={{ gap: '12px' }}>
          {user ? (
            <Link to={user.role === 'donor' ? '/donor' : '/recipient'} className="btn btn-primary">
              Dashboard <ArrowRight size={16} />
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">Sign In</Link>
              <Link to="/register" className="btn btn-primary">Get Started <ArrowRight size={16} /></Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero */}
      <section className="hero">
        <div className="hero-content">
          <div className="hero-badge">
            <Zap size={14} /> AI-Powered Food Rescue Platform
          </div>
          <h1>
            Bridging the Gap Between{' '}
            <span className="gradient-text">Surplus & Need</span>
          </h1>
          <p>
            FoodLink connects food donors with NGOs using intelligent AI matching and real-time mapping. 
            Reduce waste, feed communities, and make a measurable social impact.
          </p>
          <div className="hero-buttons">
            <Link to="/register" className="btn btn-primary btn-lg">
              Start Donating <ArrowRight size={18} />
            </Link>
            <Link to="/map" className="btn btn-secondary btn-lg" style={{ background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.2)' }}>
              <MapPin size={18} /> Explore Map
            </Link>
          </div>
          <div className="hero-stats">
            <div className="hero-stat animate-slideUp stagger-1">
              <div className="stat-number">{stats?.total_meals_provided || '10K+'}</div>
              <div className="stat-label">Meals Provided</div>
            </div>
            <div className="hero-stat animate-slideUp stagger-2">
              <div className="stat-number">{stats?.total_kg_saved ? `${Math.round(stats.total_kg_saved)}` : '5K+'}</div>
              <div className="stat-label">Kg Food Saved</div>
            </div>
            <div className="hero-stat animate-slideUp stagger-3">
              <div className="stat-number">{stats?.active_donors || '50+'}</div>
              <div className="stat-label">Active Donors</div>
            </div>
            <div className="hero-stat animate-slideUp stagger-4">
              <div className="stat-number">{stats?.co2_saved_kg ? `${Math.round(stats.co2_saved_kg)}` : '12K+'}</div>
              <div className="stat-label">Kg CO₂ Saved</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="landing-section">
        <div className="section-header">
          <span className="section-badge">Features</span>
          <h2>Powerful Tools for Food Rescue</h2>
          <p>Everything you need to efficiently connect surplus food with those who need it most.</p>
        </div>
        <div className="features-grid">
          <div className="feature-card animate-slideUp stagger-1">
            <div className="feature-icon"><MapPin size={28} /></div>
            <h3>Real-Time Surplus Mapping</h3>
            <p>Interactive maps show available food surplus in your area. Filter by type, urgency, and distance for instant discovery.</p>
          </div>
          <div className="feature-card animate-slideUp stagger-2">
            <div className="feature-icon" style={{ background: 'var(--accent-50)', color: 'var(--accent-600)' }}><Zap size={28} /></div>
            <h3>AI-Powered Matching</h3>
            <p>Our intelligent algorithm considers proximity, food type, urgency, capacity, and reliability for optimal donor-NGO pairings.</p>
          </div>
          <div className="feature-card animate-slideUp stagger-3">
            <div className="feature-icon" style={{ background: 'var(--success-light)', color: 'var(--success)' }}><Truck size={28} /></div>
            <h3>Streamlined Logistics</h3>
            <p>Automated notifications, route optimization, and real-time status tracking ensure seamless pickup and delivery.</p>
          </div>
          <div className="feature-card animate-slideUp stagger-4">
            <div className="feature-icon" style={{ background: 'var(--info-light)', color: 'var(--info)' }}><BarChart3 size={28} /></div>
            <h3>Impact Analytics</h3>
            <p>Comprehensive dashboards showing meals provided, food saved, CO₂ reduced, and community impact metrics.</p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="landing-section" style={{ background: 'var(--bg-tertiary)', maxWidth: '100%', borderRadius: 0 }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div className="section-header">
            <span className="section-badge">Process</span>
            <h2>How FoodLink Works</h2>
            <p>From surplus food to served meals in four simple steps.</p>
          </div>
          <div className="steps-grid">
            <div className="step-card">
              <div className="step-number">1</div>
              <h3>List Surplus</h3>
              <p>Donors register and post available food with details, quantity, and expiry time.</p>
            </div>
            <div className="step-card">
              <div className="step-number">2</div>
              <h3>AI Matches</h3>
              <p>Our algorithm finds the best recipient based on proximity, need, and food compatibility.</p>
            </div>
            <div className="step-card">
              <div className="step-number">3</div>
              <h3>Coordinate</h3>
              <p>Automated notifications and optimized routes enable efficient pickup scheduling.</p>
            </div>
            <div className="step-card">
              <div className="step-number">4</div>
              <h3>Deliver</h3>
              <p>Food reaches communities in need, reducing waste and hunger simultaneously.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Impact Stats */}
      <section className="landing-section">
        <div className="section-header">
          <span className="section-badge">Impact</span>
          <h2>Measurable Social Impact</h2>
          <p>Every donation creates a ripple effect of positive change.</p>
        </div>
        <div className="grid-stats" style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div className="stats-card">
            <div className="stats-icon green"><Leaf size={24} /></div>
            <div className="stats-info">
              <h4>CO₂ Emissions Reduced</h4>
              <div className="stats-value">{stats?.co2_saved_kg || 0} kg</div>
              <div className="stats-change positive">↑ Saving the planet</div>
            </div>
          </div>
          <div className="stats-card">
            <div className="stats-icon amber"><Heart size={24} /></div>
            <div className="stats-info">
              <h4>Communities Served</h4>
              <div className="stats-value">{stats?.active_recipients || 0}+</div>
              <div className="stats-change positive">↑ Growing network</div>
            </div>
          </div>
          <div className="stats-card">
            <div className="stats-icon teal"><Utensils size={24} /></div>
            <div className="stats-info">
              <h4>Meals Delivered</h4>
              <div className="stats-value">{stats?.total_meals_provided || 0}</div>
              <div className="stats-change positive">↑ Feeding neighbors</div>
            </div>
          </div>
          <div className="stats-card">
            <div className="stats-icon blue"><TrendingUp size={24} /></div>
            <div className="stats-info">
              <h4>Food Rescued</h4>
              <div className="stats-value">{stats?.total_kg_saved || 0} kg</div>
              <div className="stats-change positive">↑ Zero waste mission</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <div className="cta-section">
        <h2>Ready to Make a Difference?</h2>
        <p>Join FoodLink today and help bridge the gap between food surplus and hunger in your community.</p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/register" className="btn btn-primary btn-lg" style={{ background: 'white', color: 'var(--primary-700)' }}>
            Join as Donor <ChevronRight size={18} />
          </Link>
          <Link to="/register" className="btn btn-lg" style={{ background: 'rgba(255,255,255,0.15)', color: 'white', border: '1px solid rgba(255,255,255,0.3)' }}>
            Join as NGO <ChevronRight size={18} />
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer style={{ background: 'var(--gray-900)', color: 'var(--gray-400)', padding: '40px 24px', textAlign: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '12px', color: 'white', fontWeight: 700, fontSize: '1.2rem' }}>
          <span style={{ fontSize: '1.4rem' }}>🍽️</span> FoodLink
        </div>
        <p style={{ fontSize: '14px', maxWidth: '500px', margin: '0 auto 20px' }}>
          AI-Powered Food Surplus Mapping & Donation Coordination Platform
        </p>
        <p style={{ fontSize: '12px' }}>
          © 2026 FoodLink. Final Year Project. Built with ❤️ for a hunger-free world.
        </p>
      </footer>
    </div>
  );
}
