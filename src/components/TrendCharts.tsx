import React from 'react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ComposedChart, Line, Bar
} from 'recharts';
import { type DailyData } from '../utils/csvParser';

interface TrendChartsProps {
  data: DailyData[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="recharts-default-tooltip" style={{ padding: '10px' }}>
        <p style={{ margin: '0 0 10px', fontWeight: 'bold' }}>{label}</p>
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        {payload.map((entry: any, index: number) => (
          <p key={index} style={{ color: entry.color, margin: '5px 0', fontSize: '0.9rem' }}>
            {entry.name}: {
              entry.name.includes('비용') || entry.name.includes('매출액') || entry.name.includes('단가')
                ? new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 }).format(entry.value)
                : new Intl.NumberFormat('ko-KR').format(entry.value)
            }
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export const TrendCharts: React.FC<TrendChartsProps> = ({ data }) => {
  // Format date to show only MM.DD
  const formattedData = data.map(d => ({
    ...d,
    displayDate: d.date.split('.').slice(1, 3).join('.'),
  }));

  return (
    <div className="charts-grid">
      <div className="glass-panel chart-container">
        <h3 className="chart-header">비용 및 전환매출액 추이</h3>
        <div className="chart-body">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={formattedData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorCost" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
              <XAxis dataKey="displayDate" stroke="#94a3b8" tick={{ fill: '#94a3b8' }} />
              <YAxis yAxisId="left" stroke="#94a3b8" tick={{ fill: '#94a3b8' }} tickFormatter={(val) => `${val / 10000}만`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ paddingTop: '20px' }}/>
              <Area yAxisId="left" type="monotone" dataKey="revenue" name="전환매출액" stroke="#8b5cf6" fillOpacity={1} fill="url(#colorRevenue)" />
              <Area yAxisId="left" type="monotone" dataKey="cost" name="총비용" stroke="#3b82f6" fillOpacity={1} fill="url(#colorCost)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="glass-panel chart-container">
        <h3 className="chart-header">클릭수 및 전환수 추이</h3>
        <div className="chart-body">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={formattedData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
              <XAxis dataKey="displayDate" stroke="#94a3b8" tick={{ fill: '#94a3b8' }} />
              <YAxis yAxisId="left" stroke="#94a3b8" tick={{ fill: '#94a3b8' }} />
              <YAxis yAxisId="right" orientation="right" stroke="#10b981" tick={{ fill: '#10b981' }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ paddingTop: '20px' }}/>
              <Bar yAxisId="left" dataKey="clicks" name="클릭수" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              <Line yAxisId="right" type="monotone" dataKey="conversions" name="전환수" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
