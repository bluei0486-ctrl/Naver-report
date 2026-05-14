import React from 'react';
import { type ReportSummary } from '../utils/csvParser';
import { DollarSign, MousePointerClick, TrendingUp, Target, Eye, Activity, Percent } from 'lucide-react';

interface SummaryCardsProps {
  summary: ReportSummary;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 }).format(value);
};

const formatNumber = (value: number) => {
  return new Intl.NumberFormat('ko-KR').format(value);
};

export const SummaryCards: React.FC<SummaryCardsProps> = ({ summary }) => {
  return (
    <div className="summary-cards">
      <div className="glass-panel card">
        <div className="card-title">
          <DollarSign size={18} className="text-accent" style={{ color: 'var(--accent-color)' }} />
          총 비용
        </div>
        <div className="card-value">{formatCurrency(summary.totalCost)}</div>
      </div>

      <div className="glass-panel card">
        <div className="card-title">
          <TrendingUp size={18} style={{ color: '#8b5cf6' }} />
          총 전환매출액
        </div>
        <div className="card-value">{formatCurrency(summary.totalRevenue)}</div>
        <div className="card-trend trend-positive">
          ROAS: {summary.avgRoas.toFixed(2)}%
        </div>
      </div>

      <div className="glass-panel card">
        <div className="card-title">
          <Target size={18} style={{ color: '#10b981' }} />
          총 전환수
        </div>
        <div className="card-value">{formatNumber(summary.totalConversions)}</div>
        <div className="card-trend trend-positive">
          CVR: {summary.avgCvr.toFixed(2)}%
        </div>
      </div>

      <div className="glass-panel card">
        <div className="card-title">
          <Activity size={18} style={{ color: '#3b82f6' }} />
          ROAS (광고수익률)
        </div>
        <div className="card-value">{summary.avgRoas.toFixed(2)}%</div>
        <div className="card-trend text-secondary">
          평균 수익률
        </div>
      </div>

      <div className="glass-panel card">
        <div className="card-title">
          <MousePointerClick size={18} style={{ color: '#f59e0b' }} />
          클릭수
        </div>
        <div className="card-value">{formatNumber(summary.totalClicks)}</div>
        <div className="card-trend text-secondary">
          CPC: {formatCurrency(summary.avgCpc)}
        </div>
      </div>

      <div className="glass-panel card">
        <div className="card-title">
          <Percent size={18} style={{ color: '#8b5cf6' }} />
          클릭률 (CTR)
        </div>
        <div className="card-value">{summary.avgCtr.toFixed(2)}%</div>
        <div className="card-trend text-secondary">
          평균 클릭률
        </div>
      </div>

      <div className="glass-panel card">
        <div className="card-title">
          <Eye size={18} style={{ color: '#ec4899' }} />
          노출수
        </div>
        <div className="card-value">{formatNumber(summary.totalImpressions)}</div>
        <div className="card-trend text-secondary">
          CTR: {summary.avgCtr.toFixed(2)}%
        </div>
      </div>
    </div>
  );
};
