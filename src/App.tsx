import { useState } from 'react';
import { FileUploader } from './components/FileUploader';
import { ReportDashboard } from './components/ReportDashboard';
import { parseNaverAdsCsv, type ParsedReport } from './utils/csvParser';

function App() {
  const [reportData, setReportData] = useState<ParsedReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleFileUpload = async (file: File) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await parseNaverAdsCsv(file);
      setReportData(data);
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : '파일을 분석하는 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {!reportData ? (
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', justifyContent: 'center' }}>
          <FileUploader onFileUpload={handleFileUpload} />
          
          <div style={{ textAlign: 'center', marginTop: '1.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            ※ 사용중 오류 발생시 개별 문의 주시면 대단히 감사하겠습니다. ※
          </div>


          {isLoading && (
            <div style={{ textAlign: 'center', marginTop: '1rem', color: 'var(--accent-color)' }}>
              파일을 분석 중입니다...
            </div>
          )}

          {error && (
            <div style={{ textAlign: 'center', marginTop: '1rem', color: 'var(--danger-color)', background: 'rgba(239, 68, 68, 0.1)', padding: '1rem', borderRadius: '8px', maxWidth: '600px', margin: '1rem auto' }}>
              {error}
            </div>
          )}
        </div>
      ) : (
        <ReportDashboard report={reportData} onReset={() => setReportData(null)} />
      )}
    </>
  );
}

export default App;
