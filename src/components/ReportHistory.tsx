import React, { useEffect, useState, useCallback } from 'react';
import { Download, Trash2, FileText, Image as ImageIcon, RefreshCw } from 'lucide-react';
import { type ReportRecord, fetchReports, deleteReport, deleteAllReports } from '../utils/reportApi';

interface ReportHistoryProps {
  refreshTrigger: number;
}

const formatSize = (bytes: number) => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleString('ko-KR', {
    month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
};

export const ReportHistory: React.FC<ReportHistoryProps> = ({ refreshTrigger }) => {
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [clearingAll, setClearingAll] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchReports();
      setReports(data);
    } catch {
      /* 서버 미시작 시 조용히 실패 */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load, refreshTrigger]);

  const handleForceDownload = (id: string, originalName: string) => {
    const safeName = encodeURIComponent(originalName);
    // 백엔드 다이렉트 주소 + URL 끝부분을 파일명으로 장식!
    window.location.href = `http://localhost:3001/api/download/${id}/${safeName}`;
  };

  const handleDeleteAll = async () => {
    if (!window.confirm(`저장된 리포트 ${reports.length}개를 모두 삭제할까요?`)) return;
    setClearingAll(true);
    try {
      await deleteAllReports();
      setReports([]);
    } catch {
      alert('전체 삭제에 실패했습니다.');
    } finally {
      setClearingAll(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteReport(id);
      setReports(prev => prev.filter(r => r.id !== id));
    } catch {
      alert('삭제에 실패했습니다.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="glass-panel" style={{ marginTop: '2rem', padding: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>📁 최근 생성 리포트</h3>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {reports.length > 0 && (
            <button
              onClick={handleDeleteAll}
              disabled={clearingAll}
              style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', color: '#f87171', cursor: 'pointer', fontSize: '0.75rem', padding: '4px 10px' }}
            >
              {clearingAll ? '삭제 중...' : '전체 삭제'}
            </button>
          )}
          <button
            onClick={load}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem' }}
          >
            <RefreshCw size={14} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
            새로고침
          </button>
        </div>
      </div>

      {reports.length === 0 && !loading && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', textAlign: 'center', padding: '1.5rem 0' }}>
          저장된 리포트가 없습니다.
        </p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {reports.map(r => (
          <div
            key={r.id}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '0.75rem 1rem',
              background: 'rgba(255,255,255,0.04)',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.08)',
              gap: '0.75rem',
            }}
          >
            {/* 아이콘 + 파일명 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flex: 1, minWidth: 0 }}>
              {r.type === 'pdf'
                ? <FileText size={18} style={{ color: '#f43f5e', flexShrink: 0 }} />
                : <ImageIcon size={18} style={{ color: '#8b5cf6', flexShrink: 0 }} />
              }
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.875rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {r.originalName}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  {formatDate(r.createdAt)} · {formatSize(r.size)}
                </div>
              </div>
            </div>

            {/* 버튼 영역 */}
            <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
              {/* 다운로드 */}
              <button
                onClick={() => handleForceDownload(r.id, r.originalName)}
                title="다운로드"
                style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  width: '32px', height: '32px', borderRadius: '8px',
                  background: 'rgba(99,102,241,0.2)', color: '#818cf8',
                  border: '1px solid rgba(99,102,241,0.3)',
                  cursor: 'pointer', transition: 'background 0.2s',
                }}
              >
                <Download size={15} />
              </button>

              {/* 삭제 */}
              <button
                onClick={() => handleDelete(r.id)}
                disabled={deletingId === r.id}
                title="삭제"
                style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  width: '32px', height: '32px', borderRadius: '8px',
                  background: 'rgba(239,68,68,0.15)', color: '#f87171',
                  border: '1px solid rgba(239,68,68,0.25)',
                  cursor: 'pointer', transition: 'background 0.2s',
                }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
