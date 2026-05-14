export interface ReportRecord {
  id: string;
  originalName: string;
  type: 'pdf' | 'image';
  filename: string;
  size: number;
  createdAt: string;
}

/**
 * Blob을 서버에 업로드하고 저장된 레코드를 반환한다.
 */
export const uploadReport = async (
  blob: Blob,
  originalName: string,
  type: 'pdf' | 'image'
): Promise<ReportRecord> => {
  const formData = new FormData();
  formData.append('file', blob, originalName);
  formData.append('originalName', originalName);
  formData.append('type', type);

  const res = await fetch('/api/reports', { method: 'POST', body: formData });
  if (!res.ok) throw new Error(`Upload failed: ${res.statusText}`);
  return res.json();
};

/**
 * 저장된 리포트 목록을 조회한다.
 */
export const fetchReports = async (): Promise<ReportRecord[]> => {
  const res = await fetch('/api/reports');
  if (!res.ok) throw new Error('Failed to fetch reports');
  return res.json();
};

/**
 * 서버 다운로드 URL을 반환한다.
 * 브라우저가 이 URL로 이동하면 Content-Disposition 헤더에 의해 파일명이 보장된다.
 */
export const getDownloadUrl = (id: string) => `/api/reports/${id}/download`;

/**
 * 리포트를 삭제한다.
 */
export const deleteReport = async (id: string): Promise<void> => {
  const res = await fetch(`/api/reports/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Delete failed');
};

/**
 * 저장된 리포트를 전체 삭제한다.
 */
export const deleteAllReports = async (): Promise<void> => {
  const res = await fetch('/api/reports', { method: 'DELETE' });
  if (!res.ok) throw new Error('Delete all failed');
};
