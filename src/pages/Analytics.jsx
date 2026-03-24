import { useState, useEffect } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement, PointElement, LineElement, Filler } from 'chart.js';
import api from '../utils/api';
import { getFoodLabel, formatNumber } from '../utils/helpers';
import { TrendingUp, Utensils, Leaf, Heart, Users, Award, BarChart3, PieChart } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement, PointElement, LineElement, Filler);

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom', labels: { padding: 20, usePointStyle: true, font: { size: 12, family: 'Inter' } } },
    tooltip: { backgroundColor: '#0f172a', titleFont: { family: 'Inter' }, bodyFont: { family: 'Inter' }, padding: 12, cornerRadius: 8 },
  },
  scales: {
    x: { grid: { display: false }, ticks: { font: { size: 11, family: 'Inter' } } },
    y: { grid: { color: 'rgba(0,0,0,0.05)' }, ticks: { font: { size: 11, family: 'Inter' } } },
  },
};

export default function Analytics() {
  const [overview, setOverview] = useState(null);
  const [trends, setTrends] = useState(null);
  const [impact, setImpact] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getOverview(), api.getTrends(), api.getImpact()])
      .then(([o, t, i]) => { setOverview(o); setTrends(t); setImpact(i); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-page"><div className="loading-spinner"></div><p>Loading analytics...</p></div>;

  // Chart data
  const donationTrendsData = {
    labels: trends?.daily_donations?.map(d => new Date(d.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })) || [],
    datasets: [{
      label: 'Donations',
      data: trends?.daily_donations?.map(d => d.donations) || [],
      backgroundColor: 'rgba(13, 148, 136, 0.5)',
      borderColor: '#0d9488',
      borderWidth: 2,
      borderRadius: 6,
    }],
  };

  const foodTypeData = {
    labels: trends?.by_food_type?.map(d => getFoodLabel(d.food_type)) || [],
    datasets: [{
      data: trends?.by_food_type?.map(d => d.count) || [],
      backgroundColor: ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4', '#6b7280'],
      borderWidth: 0,
    }],
  };

  const kgTrendsData = {
    labels: trends?.daily_donations?.map(d => new Date(d.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })) || [],
    datasets: [{
      label: 'Kg Donated',
      data: trends?.daily_donations?.map(d => d.kg_donated) || [],
      borderColor: '#f59e0b',
      backgroundColor: 'rgba(245, 158, 11, 0.1)',
      fill: true,
      tension: 0.4,
      pointRadius: 4,
      pointBackgroundColor: '#f59e0b',
    }],
  };

  const statusData = {
    labels: trends?.by_status?.map(d => d.status.charAt(0).toUpperCase() + d.status.slice(1).replace('_', ' ')) || [],
    datasets: [{
      data: trends?.by_status?.map(d => d.count) || [],
      backgroundColor: ['#3b82f6', '#0d9488', '#f59e0b', '#22c55e', '#ef4444', '#6b7280'],
      borderWidth: 0,
    }],
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>📊 Analytics Dashboard</h1>
          <p>Track your impact and food rescue metrics</p>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid-stats">
        <div className="stats-card">
          <div className="stats-icon teal"><Utensils size={22} /></div>
          <div className="stats-info">
            <h4>Meals Provided</h4>
            <div className="stats-value">{formatNumber(overview?.total_meals_provided || 0)}</div>
            <div className="stats-change positive">↑ Lives impacted</div>
          </div>
        </div>
        <div className="stats-card">
          <div className="stats-icon green"><Leaf size={22} /></div>
          <div className="stats-info">
            <h4>Food Saved</h4>
            <div className="stats-value">{formatNumber(overview?.total_kg_saved || 0)} kg</div>
            <div className="stats-change positive">↑ Zero waste</div>
          </div>
        </div>
        <div className="stats-card">
          <div className="stats-icon amber"><TrendingUp size={22} /></div>
          <div className="stats-info">
            <h4>CO₂ Reduced</h4>
            <div className="stats-value">{formatNumber(overview?.co2_saved_kg || 0)} kg</div>
            <div className="stats-change positive">↑ Planet saved</div>
          </div>
        </div>
        <div className="stats-card">
          <div className="stats-icon blue"><Users size={22} /></div>
          <div className="stats-info">
            <h4>Active Network</h4>
            <div className="stats-value">{(overview?.active_donors || 0) + (overview?.active_recipients || 0)}</div>
            <div className="stats-change positive">{overview?.active_donors || 0} donors, {overview?.active_recipients || 0} NGOs</div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid-2" style={{ marginBottom: '24px' }}>
        <div className="card">
          <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BarChart3 size={20} style={{ color: 'var(--primary-600)' }} /> Donation Trends
          </h3>
          <div className="chart-container">
            <Bar data={donationTrendsData} options={chartOptions} />
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PieChart size={20} style={{ color: 'var(--accent-600)' }} /> Food Types Distribution
          </h3>
          <div className="chart-container">
            <Doughnut data={foodTypeData} options={{ ...chartOptions, scales: undefined }} />
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: '24px' }}>
        <div className="card">
          <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingUp size={20} style={{ color: 'var(--accent-600)' }} /> Food Saved Over Time (kg)
          </h3>
          <div className="chart-container">
            <Line data={kgTrendsData} options={chartOptions} />
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PieChart size={20} style={{ color: 'var(--primary-600)' }} /> Donation Status
          </h3>
          <div className="chart-container">
            <Doughnut data={statusData} options={{ ...chartOptions, scales: undefined }} />
          </div>
        </div>
      </div>

      {/* Impact Metrics */}
      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginBottom: '16px' }}>
            <Award size={20} style={{ display: 'inline', verticalAlign: 'middle', color: 'var(--accent-500)', marginRight: '8px' }} />
            Top Donors
          </h3>
          <div className="table-container" style={{ border: 'none' }}>
            <table className="table">
              <thead>
                <tr><th>#</th><th>Organization</th><th>Donated</th><th>Count</th></tr>
              </thead>
              <tbody>
                {(impact?.top_donors || []).map((donor, i) => (
                  <tr key={i}>
                    <td>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</td>
                    <td><strong>{donor.org_name || donor.name}</strong></td>
                    <td>{donor.total_kg_donated} kg</td>
                    <td>{donor.total_donations}</td>
                  </tr>
                ))}
                {(impact?.top_donors || []).length === 0 && (
                  <tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No data yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '16px' }}>
            <Heart size={20} style={{ display: 'inline', verticalAlign: 'middle', color: 'var(--danger)', marginRight: '8px' }} />
            Top Recipients
          </h3>
          <div className="table-container" style={{ border: 'none' }}>
            <table className="table">
              <thead>
                <tr><th>#</th><th>Organization</th><th>Received</th></tr>
              </thead>
              <tbody>
                {(impact?.top_recipients || []).map((recip, i) => (
                  <tr key={i}>
                    <td>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</td>
                    <td><strong>{recip.org_name || recip.name}</strong></td>
                    <td>{recip.total_kg_received} kg</td>
                  </tr>
                ))}
                {(impact?.top_recipients || []).length === 0 && (
                  <tr><td colSpan="3" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No data yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Additional Stats */}
      <div className="grid-2" style={{ marginTop: '24px' }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <h4 style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Average Match Score</h4>
          <div style={{ fontSize: '3rem', fontWeight: 900, color: 'var(--primary-600)', letterSpacing: '-0.03em' }}>
            {(impact?.avg_match_score || 0).toFixed(1)}%
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>AI Algorithm Precision</p>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <h4 style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Avg. Delivery Time</h4>
          <div style={{ fontSize: '3rem', fontWeight: 900, color: 'var(--accent-600)', letterSpacing: '-0.03em' }}>
            {(impact?.avg_delivery_time_hours || 0).toFixed(1)}h
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>From Match to Delivery</p>
        </div>
      </div>
    </div>
  );
}
