import React, { useState } from 'react';
import { type ParsedReport } from '../utils/csvParser';
import { SummaryCards } from './SummaryCards';
import { TrendCharts } from './TrendCharts';
import { ReportHistory } from './ReportHistory';
import { Download, Image as ImageIcon, Copy, CheckCircle, Loader, CloudUpload } from 'lucide-react';
import { preparePDFBlob, captureAsCanvas } from '../utils/exportUtils';
import { uploadReport } from '../utils/reportApi';

interface ReportDashboardProps {
  report: ParsedReport;
  onReset: () => void;
}

type PDFState = 'idle' | 'generating' | 'ready' | 'uploading' | 'done';
type ImageState = 'idle' | 'capturing' | 'uploading' | 'done';

export const ReportDashboard: React.FC<ReportDashboardProps> = ({ report, onReset }) => {
  const [pdfState, setPdfState] = useState<PDFState>('idle');
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [imageState, setImageState] = useState<ImageState>('idle');
  const [historyRefresh, setHistoryRefresh] = useState(0);

  const isBusy = pdfState === 'generating' || pdfState === 'uploading'
    || imageState === 'capturing' || imageState === 'uploading';

  // ── PDF: Step 1 — 백그라운드 생성 ──────────────────────────
  const handlePreparePDF = async () => {
    setPdfState('generating');
    setPdfBlob(null);
    try {
      const blob = await preparePDFBlob('report-content');
      setPdfBlob(blob);
      setPdfState('ready');
    } catch (error) {
      console.error(error);
      alert('PDF 생성 중 오류가 발생했습니다.');
      setPdfState('idle');
    }
  };

  // ── PDF: Step 2 — 서버 업로드 (직접 클릭, 신뢰된 이벤트) ──
  const handleUploadPDF = async () => {
    if (!pdfBlob) return;
    setPdfState('uploading');
    try {
      await uploadReport(pdfBlob, 'naver_ads_report.pdf', 'pdf');
      setPdfState('done');
      setHistoryRefresh(n => n + 1);
      // 2초 후 버튼 초기화
      setTimeout(() => { setPdfState('idle'); setPdfBlob(null); }, 2000);
    } catch (error) {
      console.error(error);
      alert('서버 저장에 실패했습니다. 서버가 실행 중인지 확인해 주세요.');
      setPdfState('ready'); // ready 상태로 롤백해서 재시도 가능
    }
  };

  // ── 이미지: 캡처 후 서버 업로드 ────────────────────────────
  const handleUploadImage = async () => {
    setImageState('capturing');
    try {
      const canvas = await captureAsCanvas('report-content');
      setImageState('uploading');
      const blob: Blob = await new Promise((res, rej) =>
        canvas.toBlob(b => b ? res(b) : rej(new Error('toBlob failed')), 'image/png')
      );
      await uploadReport(blob, 'naver_ads_report.png', 'image');
      setImageState('done');
      setHistoryRefresh(n => n + 1);
      setTimeout(() => setImageState('idle'), 2000);
    } catch (error) {
      console.error(error);
      alert('이미지 저장에 실패했습니다.');
      setImageState('idle');
    }
  };

  // ── 클립보드 복사 (기존 로직 유지) ─────────────────────────
  const handleCopyImage = async () => {
    try {
      const canvas = await captureAsCanvas('report-content');
      await new Promise<void>((res, rej) =>
        canvas.toBlob(async blob => {
          if (!blob) { rej(new Error('toBlob failed')); return; }
          try {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            res();
          } catch (e) { rej(e); }
        }, 'image/png')
      );
      alert('이미지가 클립보드에 복사되었습니다! (Ctrl+V로 붙여넣기 가능)');
    } catch (error) {
      console.error(error);
      alert('클립보드 복사 중 오류가 발생했습니다.');
    }
  };

  // ── PDF 버튼 렌더 ───────────────────────────────────────────
  const renderPDFButton = () => {
    if (pdfState === 'generating') return (
      <button className="btn btn-primary" disabled style={{ opacity: 0.7 }}>
        <Loader size={18} style={{ animation: 'spin 1s linear infinite' }} />
        PDF 생성 중...
      </button>
    );
    if (pdfState === 'ready') return (
      <button
        className="btn btn-primary"
        onClick={handleUploadPDF}
        style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 0 16px rgba(16,185,129,0.4)' }}
      >
        <CloudUpload size={18} />
        저장하기
      </button>
    );
    if (pdfState === 'uploading') return (
      <button className="btn btn-primary" disabled style={{ opacity: 0.7 }}>
        <Loader size={18} style={{ animation: 'spin 1s linear infinite' }} />
        저장 중...
      </button>
    );
    if (pdfState === 'done') return (
      <button className="btn btn-primary" disabled style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
        <CheckCircle size={18} />
        저장 완료!
      </button>
    );
    return (
      <button className="btn btn-primary" onClick={handlePreparePDF} disabled={isBusy}>
        <Download size={18} />
        PDF
      </button>
    );
  };

  // ── 이미지 버튼 렌더 ────────────────────────────────────────
  const renderImageButton = () => {
    if (imageState === 'capturing') return (
      <button className="btn btn-primary" disabled style={{ opacity: 0.7 }}>
        <Loader size={18} style={{ animation: 'spin 1s linear infinite' }} />
        캡처 중...
      </button>
    );
    if (imageState === 'uploading') return (
      <button className="btn btn-primary" disabled style={{ opacity: 0.7 }}>
        <Loader size={18} style={{ animation: 'spin 1s linear infinite' }} />
        저장 중...
      </button>
    );
    if (imageState === 'done') return (
      <button className="btn btn-primary" disabled style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
        <CheckCircle size={18} />
        저장 완료!
      </button>
    );
    return (
      <button className="btn btn-primary" onClick={handleUploadImage} disabled={isBusy}>
        <ImageIcon size={18} />
        이미지
      </button>
    );
  };

  return (
    <div className="app-container dashboard">
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>

      <div className="dashboard-header">
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem' }}>주간 퍼포먼스 리포트</h2>
          <div className="date-range">
            {report.summary.startDate} ~ {report.summary.endDate}
          </div>
        </div>
        <div className="action-buttons">
          <button className="btn btn-secondary" onClick={onReset} disabled={isBusy}>
            다른 파일 업로드
          </button>
          <button className="btn btn-primary" onClick={handleCopyImage} disabled={isBusy}>
            <Copy size={18} />
            복사
          </button>
          {renderImageButton()}
          {renderPDFButton()}
        </div>
      </div>

      <div id="report-content" className="report-view">
        <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 700, background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: '0.25rem' }}>
              네이버 광고 성과 리포트
            </h1>
            <div style={{ color: 'var(--text-secondary)' }}>
              기간: {report.summary.startDate} ~ {report.summary.endDate}
            </div>
          </div>
        </div>

        <SummaryCards summary={report.summary} />
        <TrendCharts data={report.dailyData} />

        <div style={{ marginTop: '2rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          Generated by Antigravity Report Summarizer
        </div>
      </div>

      {/* 히스토리 패널 — 저장된 리포트 목록 */}
      <ReportHistory refreshTrigger={historyRefresh} />
    </div>
  );
};
