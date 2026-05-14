import express from 'express';
import multer from 'multer';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

// ─── 디렉터리 초기화 ────────────────────────────────────────
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const DATA_DIR = path.join(__dirname, 'data');
const META_FILE = path.join(DATA_DIR, 'reports.json');

if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(META_FILE)) fs.writeFileSync(META_FILE, '[]', 'utf-8');

// ─── 미들웨어 ───────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ─── multer 설정 (원본 파일명 유지) ─────────────────────────
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const id = uuidv4();
    const ext = path.extname(file.originalname) || '.pdf';
    cb(null, `${id}${ext}`);
  },
});
const upload = multer({ storage });

// ─── 메타데이터 헬퍼 ────────────────────────────────────────
const readMeta = () => JSON.parse(fs.readFileSync(META_FILE, 'utf-8'));
const writeMeta = (data) => fs.writeFileSync(META_FILE, JSON.stringify(data, null, 2), 'utf-8');

// ─── API: 파일 업로드 ────────────────────────────────────────
// POST /api/reports
// Body: multipart/form-data  { file, originalName, type }
app.post('/api/reports', upload.single('file'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const id = path.basename(req.file.filename, path.extname(req.file.filename));
    const originalName = req.body.originalName || req.file.originalname;
    const type = req.body.type || 'pdf'; // 'pdf' | 'image'
    const ext = path.extname(req.file.filename);

    const record = {
      id,
      originalName,
      type,
      filename: req.file.filename,
      size: req.file.size,
      createdAt: new Date().toISOString(),
    };

    const meta = readMeta();
    // 최신 순 정렬, 최대 20개 유지
    meta.unshift(record);
    if (meta.length > 20) meta.splice(20);
    writeMeta(meta);

    res.status(201).json(record);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// ─── API: 리포트 목록 조회 ──────────────────────────────────
// GET /api/reports
app.get('/api/reports', (_req, res) => {
  try {
    res.json(readMeta());
  } catch (err) {
    res.status(500).json({ error: 'Failed to read report list' });
  }
});

// URL 끝에 파일명이 오도록 라우팅 변경
app.get('/api/download/:id/:filename', (req, res) => {
  const meta = readMeta();
  const record = meta.find((r) => r.id === req.params.id);
  if (!record) return res.status(404).send('Not found');

  const filePath = path.join(UPLOADS_DIR, record.filename);
  
  // 헤더 충돌 방지를 위해 오직 res.download만 깔끔하게 사용
  res.download(filePath, record.originalName);
});

// ─── API: 리포트 전체 삭제 ──────────────────────────────────────
// DELETE /api/reports  ← 반드시 /:id 라우터보다 앞에 위치해야 함
app.delete('/api/reports', (req, res) => {
  try {
    // 1. JSON 메타데이터를 빈 배열로 완전히 초기화
    writeMeta([]);

    // 2. uploads 폴더 내부의 실제 파일들(PDF, PNG) 모두 삭제
    const files = fs.readdirSync(UPLOADS_DIR);
    for (const file of files) {
      fs.unlinkSync(path.join(UPLOADS_DIR, file));
    }

    res.json({ success: true, message: 'All reports deleted successfully' });
  } catch (err) {
    console.error('Delete all error:', err);
    res.status(500).json({ error: 'Failed to delete all reports' });
  }
});

// ─── API: 리포트 개별 삭제 ──────────────────────────────────────
// DELETE /api/reports/:id
app.delete('/api/reports/:id', (req, res) => {
  try {
    const meta = readMeta();
    const idx = meta.findIndex((r) => r.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Not found' });

    const record = meta[idx];
    const filePath = path.join(UPLOADS_DIR, record.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    meta.splice(idx, 1);
    writeMeta(meta);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Delete failed' });
  }
});

app.listen(PORT, () => {
  console.log(`✅  Report server running at http://localhost:${PORT}`);
});
