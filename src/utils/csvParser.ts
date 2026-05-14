import Papa from 'papaparse';

export interface DailyData {
  date: string;
  impressions: number;
  clicks: number;
  ctr: number;
  cpc: number;
  cost: number;
  conversions: number;
  cvr: number;
  revenue: number;
  roas: number;
  cpa: number;
}

export interface ReportSummary {
  startDate: string;
  endDate: string;
  totalCost: number;
  totalRevenue: number;
  totalConversions: number;
  totalClicks: number;
  totalImpressions: number;
  avgRoas: number;
  avgCpc: number;
  avgCtr: number;
  avgCvr: number;
}

export interface ParsedReport {
  dailyData: DailyData[];
  summary: ReportSummary;
}

export const parseNaverAdsCsv = (file: File): Promise<ParsedReport> => {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const rows = results.data as string[][];
          if (rows.length < 2) {
            throw new Error("올바른 광고 보고서 형식이 아닙니다.");
          }

          // 1. 실제 헤더(Header) 행 동적 탐색
          let headerRowIndex = -1;
          for (let i = 0; i < Math.min(10, rows.length); i++) {
            const rowStr = rows[i].join('').replace(/\s/g, '');
            if (rowStr.includes('일별') && rowStr.includes('노출수') && rowStr.includes('클릭수')) {
              headerRowIndex = i;
              break;
            }
          }

          if (headerRowIndex === -1) {
             throw new Error("보고서에서 필수 헤더('일별', '노출수', '클릭수')를 찾을 수 없습니다.");
          }

          const headers = rows[headerRowIndex].map(h => h.trim().replace(/\s/g, ''));

          // 2. 6개 핵심 데이터 위치(Index) 추출
          let convIdx = headers.findIndex(h => h.includes('구매완료전환수'));
          if (convIdx === -1) convIdx = headers.findIndex(h => h.includes('총전환수'));
          
          let revIdx = headers.findIndex(h => h.includes('구매완료전환매출액'));
          if (revIdx === -1) revIdx = headers.findIndex(h => h.includes('총전환매출액'));

          const colIndices = {
            date: headers.findIndex(h => h.includes('일별') || h.includes('날짜')),
            impressions: headers.findIndex(h => h === '노출수'),
            clicks: headers.findIndex(h => h === '클릭수'),
            cost: headers.findIndex(h => h === '총비용'),
            conversions: convIdx,
            revenue: revIdx
          };

          // Check if core columns exist
          if (colIndices.date === -1 || colIndices.impressions === -1 || colIndices.clicks === -1) {
            throw new Error("필수 데이터 열(일별, 노출수, 클릭수)을 찾을 수 없습니다.");
          }

          const dailyData: DailyData[] = [];
          
          for (let i = headerRowIndex + 1; i < rows.length; i++) {
            const row = rows[i];
            const dateVal = row[colIndices.date];
            if (!dateVal || dateVal.trim() === "" || dateVal.includes("합계")) continue;
            
            const parseNum = (idx: number) => {
              if (idx === -1 || !row[idx]) return 0;
              const val = row[idx].toString().replace(/,/g, '');
              const num = Number(val);
              return isNaN(num) ? 0 : num;
            };

            const impressions = parseNum(colIndices.impressions);
            const clicks = parseNum(colIndices.clicks);
            const cost = parseNum(colIndices.cost);
            const conversions = parseNum(colIndices.conversions);
            const revenue = parseNum(colIndices.revenue);

            dailyData.push({
              date: dateVal.trim(),
              impressions,
              clicks,
              ctr: impressions > 0 ? (clicks / impressions) * 100 : 0,
              cpc: clicks > 0 ? cost / clicks : 0,
              cost,
              conversions,
              cvr: clicks > 0 ? (conversions / clicks) * 100 : 0,
              revenue,
              cpa: conversions > 0 ? cost / conversions : 0,
              roas: cost > 0 ? (revenue / cost) * 100 : 0
            });
          }

          dailyData.sort((a, b) => a.date.localeCompare(b.date));

          // 3. 합계 데이터 누적 산출
          let totalCost = 0;
          let totalRevenue = 0;
          let totalConversions = 0;
          let totalClicks = 0;
          let totalImpressions = 0;

          for (const d of dailyData) {
            totalCost += d.cost;
            totalRevenue += d.revenue;
            totalConversions += d.conversions;
            totalClicks += d.clicks;
            totalImpressions += d.impressions;
          }
          
          // 4. ROAS 및 CTR 직접 계산 (0 처리 방어 로직)
          const avgRoas = totalCost > 0 ? (totalRevenue / totalCost) * 100 : 0;
          const avgCtr = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
          
          const avgCpc = totalClicks > 0 ? totalCost / totalClicks : 0;
          const avgCvr = totalClicks > 0 ? (totalConversions / totalClicks) * 100 : 0;

          const startDate = dailyData.length > 0 ? dailyData[0].date : '';
          const endDate = dailyData.length > 0 ? dailyData[dailyData.length - 1].date : '';

          resolve({
            dailyData,
            summary: {
              startDate,
              endDate,
              totalCost,
              totalRevenue,
              totalConversions,
              totalClicks,
              totalImpressions,
              avgRoas,
              avgCpc,
              avgCtr,
              avgCvr
            }
          });
        } catch (error) {
          reject(error);
        }
      },
      error: (error) => {
        reject(error);
      }
    });
  });
};
