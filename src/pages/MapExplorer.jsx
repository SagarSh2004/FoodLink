import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import api from '../utils/api';
import { getFoodEmoji, getFoodLabel, formatTimeRemaining, getUrgencyLevel, getUrgencyColor } from '../utils/helpers';
import { Filter, Clock, Weight, MapPin, User, Zap } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

// Fix default marker icon issue with Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Custom colored markers
function createFoodIcon(foodType) {
  const colors = {
    cooked: '#ef4444', raw: '#22c55e', packaged: '#3b82f6',
    bakery: '#f59e0b', dairy: '#8b5cf6', produce: '#10b981',
    beverages: '#06b6d4', mixed: '#ec4899',
  };
  const color = colors[foodType] || '#6b7280';
  
  return L.divIcon({
    className: 'custom-food-marker',
    html: `<div style="
      width: 36px; height: 36px; border-radius: 50% 50% 50% 0;
      background: ${color}; transform: rotate(-45deg);
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 3px 10px rgba(0,0,0,0.3); border: 2px solid white;
    "><span style="transform: rotate(45deg); font-size: 16px;">${getFoodEmoji(foodType)}</span></div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36],
  });
}

export default function MapExplorer() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');
  const [showFilters, setShowFilters] = useState(true);

  useEffect(() => {
    api.getListings()
      .then(data => { setListings(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const filtered = filterType === 'all' ? listings : listings.filter(l => l.food_type === filterType);
  const validListings = filtered.filter(l => l.lat && l.lng);

  // Center on Bangalore
  const center = [12.9716, 77.5946];

  if (loading) return <div className="loading-page"><div className="loading-spinner"></div><p>Loading map data...</p></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>🗺️ Surplus Food Map</h1>
          <p>{validListings.length} active food listings in your area</p>
        </div>
        <button className="btn btn-secondary" onClick={() => setShowFilters(!showFilters)}>
          <Filter size={16} /> Filters
        </button>
      </div>

      {showFilters && (
        <div className="filter-bar">
          {['all', 'cooked', 'bakery', 'produce', 'dairy', 'packaged', 'raw', 'mixed', 'beverages'].map(type => (
            <button key={type} className={`filter-chip ${filterType === type ? 'active' : ''}`} onClick={() => setFilterType(type)}>
              {type === 'all' ? '🌐 All' : getFoodEmoji(type) + ' ' + getFoodLabel(type)}
            </button>
          ))}
        </div>
      )}

      <div className="map-container" style={{ height: 'calc(100vh - 250px)', minHeight: '500px' }}>
        <MapContainer center={center} zoom={12} style={{ height: '100%', width: '100%' }} scrollWheelZoom={true}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {validListings.map(listing => (
            <Marker key={listing.id} position={[parseFloat(listing.lat), parseFloat(listing.lng)]} icon={createFoodIcon(listing.food_type)}>
              <Popup>
                <div className="map-popup-content">
                  <h4>{getFoodEmoji(listing.food_type)} {listing.title}</h4>
                  <p style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <User size={12} /> {listing.donor_org || listing.donor_name}
                  </p>
                  <div className="popup-meta">
                    <span className="badge badge-primary" style={{ fontSize: '11px' }}>{getFoodLabel(listing.food_type)}</span>
                    <span className="badge badge-gray" style={{ fontSize: '11px' }}>{listing.quantity_kg} kg</span>
                    <span className={`badge badge-${getUrgencyColor(getUrgencyLevel(listing.expiry_time))}`} style={{ fontSize: '11px' }}>
                      {formatTimeRemaining(listing.expiry_time)}
                    </span>
                  </div>
                  {listing.description && (
                    <p style={{ marginTop: '8px', fontSize: '12px', lineHeight: 1.5 }}>
                      {listing.description.substring(0, 120)}...
                    </p>
                  )}
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginTop: '16px', justifyContent: 'center' }}>
        {[
          { type: 'cooked', color: '#ef4444' },
          { type: 'bakery', color: '#f59e0b' },
          { type: 'produce', color: '#10b981' },
          { type: 'dairy', color: '#8b5cf6' },
          { type: 'packaged', color: '#3b82f6' },
          { type: 'raw', color: '#22c55e' },
          { type: 'mixed', color: '#ec4899' },
        ].map(item => (
          <div key={item.type} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>
            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: item.color }} />
            {getFoodLabel(item.type)}
          </div>
        ))}
      </div>
    </div>
  );
}
