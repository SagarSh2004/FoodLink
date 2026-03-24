import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../utils/api';
import { getFoodEmoji, getFoodLabel, formatTimeRemaining, getUrgencyLevel, getUrgencyColor } from '../utils/helpers';
import { Zap, MapPin, Clock, Weight, ArrowRight, CheckCircle, Sparkles, Target } from 'lucide-react';

export default function AIMatching() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [selectedListing, setSelectedListing] = useState(null);
  const [matches, setMatches] = useState([]);
  const [matchInfo, setMatchInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [matching, setMatching] = useState(false);

  useEffect(() => {
    api.getListings('status=available')
      .then(data => { setListings(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const runMatching = async (listingId) => {
    setMatching(true);
    setMatches([]);
    try {
      const result = await api.matchListing(listingId);
      setMatches(result.matches);
      setMatchInfo(result);
      setSelectedListing(result.listing);
    } catch (err) {
      alert(err.message);
    }
    setMatching(false);
  };

  const createDonation = async (match) => {
    try {
      await api.createDonation({
        listing_id: selectedListing.id,
        recipient_id: match.recipient_id,
        match_score: match.composite_score,
        match_reasons: match.reasons,
        distance_km: match.distance_km,
      });
      alert(`✅ Match created with ${match.org_name || match.recipient_name}!`);
      // Refresh
      const data = await api.getListings('status=available');
      setListings(data);
      setMatches([]);
      setSelectedListing(null);
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) return <div className="loading-page"><div className="loading-spinner"></div><p>Loading...</p></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1><Sparkles size={28} style={{ display: 'inline', verticalAlign: 'middle', color: 'var(--accent-500)' }} /> AI Matching Engine</h1>
          <p>Intelligent donor-recipient pairing using multi-factor scoring</p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'flex-start' }}>
        {/* Left: Listings */}
        <div>
          <div className="card" style={{ marginBottom: '16px' }}>
            <h3 style={{ marginBottom: '12px' }}>📦 Available Listings</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Select a listing to run the AI matching algorithm and find optimal recipients.
            </p>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '500px', overflowY: 'auto' }}>
              {listings.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📭</div>
                  <h3>No Available Listings</h3>
                  <p>Post surplus food first to run matching.</p>
                </div>
              ) : listings.map(listing => (
                <div key={listing.id} 
                  className={`card ${selectedListing?.id === listing.id ? 'selected' : ''}`}
                  style={{ 
                    padding: '14px', cursor: 'pointer',
                    border: selectedListing?.id === listing.id ? '2px solid var(--primary-500)' : undefined,
                    background: selectedListing?.id === listing.id ? 'var(--primary-50)' : undefined,
                  }}
                  onClick={() => { setSelectedListing(listing); setMatches([]); }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '1.5rem' }}>{getFoodEmoji(listing.food_type)}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '14px' }}>{listing.title}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{listing.donor_org || listing.donor_name}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className="badge badge-gray" style={{ fontSize: '11px' }}>{listing.quantity_kg} kg</span>
                      <div style={{ marginTop: '4px' }}>
                        <span className={`badge badge-${getUrgencyColor(getUrgencyLevel(listing.expiry_time))}`} style={{ fontSize: '10px' }}>
                          {formatTimeRemaining(listing.expiry_time)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {selectedListing && (
            <button className="btn btn-primary btn-lg" onClick={() => runMatching(selectedListing.id)} disabled={matching} style={{ width: '100%' }}>
              <Zap size={18} /> {matching ? 'Running Algorithm...' : 'Run AI Matching'}
            </button>
          )}
        </div>

        {/* Right: Match Results */}
        <div>
          {!selectedListing && (
            <div className="card" style={{ textAlign: 'center', padding: '60px 24px' }}>
              <Target size={48} style={{ color: 'var(--text-muted)', margin: '0 auto 16px', opacity: 0.4 }} />
              <h3 style={{ color: 'var(--text-secondary)' }}>Select a Listing</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Choose a food listing to analyze and find the best recipient matches.</p>
            </div>
          )}

          {matching && (
            <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
              <div className="loading-spinner"></div>
              <p style={{ marginTop: '16px', color: 'var(--text-muted)' }}>
                Analyzing {matchInfo?.total_recipients_evaluated || '...'} recipients...<br />
                <small>Evaluating proximity, food compatibility, urgency, capacity & reliability</small>
              </p>
            </div>
          )}

          {!matching && matches.length > 0 && (
            <div>
              <div className="card" style={{ marginBottom: '16px', background: 'var(--primary-50)', borderColor: 'var(--primary-200)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Sparkles size={20} style={{ color: 'var(--primary-600)' }} />
                  <div>
                    <strong>{matches.length} matches found</strong>
                    <span style={{ fontSize: '13px', color: 'var(--text-muted)', marginLeft: '8px' }}>
                      from {matchInfo?.total_recipients_evaluated || 0} recipients evaluated
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {matches.map((match, idx) => (
                  <div key={match.recipient_id} className="match-card">
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                      {/* Score Circle */}
                      <div className="match-score">
                        <div className="score-circle" style={{ '--score': match.composite_score }}>
                          <span className="score-value">{Math.round(match.composite_score)}</span>
                        </div>
                      </div>

                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {idx === 0 && <span className="badge badge-accent">🏆 Best Match</span>}
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>#{idx + 1}</span>
                        </div>
                        <h4 style={{ marginTop: '4px' }}>{match.org_name || match.recipient_name}</h4>
                        <div style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                          <MapPin size={12} /> {match.distance_km} km away
                        </div>

                        {/* Score Breakdown */}
                        <div style={{ marginTop: '12px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                          {Object.entries(match.scores).map(([key, value]) => (
                            <div key={key} style={{ fontSize: '12px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                                <span style={{ textTransform: 'capitalize', color: 'var(--text-muted)' }}>{key}</span>
                                <span style={{ fontWeight: 600 }}>{value}</span>
                              </div>
                              <div className="score-bar">
                                <div className="score-bar-fill" style={{ width: `${value}%` }}></div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Reasons */}
                        <ul className="match-reasons" style={{ marginTop: '10px' }}>
                          {match.reasons.map((reason, i) => (
                            <li key={i}>{reason}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
                      <button className="btn btn-primary btn-sm" onClick={() => createDonation(match)}>
                        <CheckCircle size={14} /> Create Match <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!matching && selectedListing && matches.length === 0 && matchInfo && (
            <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
              <div className="empty-icon">😕</div>
              <h3>No Matches Found</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No suitable recipients found within the search radius. Try expanding coverage or check back later.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
