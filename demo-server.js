/**
 * DocEngine-X Demo Server
 * Simplified server for demonstration purposes
 * This version doesn't require PostgreSQL, just Redis
 */

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const redis = require('redis');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Create Redis client
const redisClient = redis.createClient({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379
});

// Middleware
app.use(express.json());
app.use(express.static('public'));

// In-memory document store (for demo)
const documents = new Map();

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'DocEngine-X API is running!' });
});

// Generate document
app.post('/api/documents/generate', async (req, res) => {
  try {
    const { templateType, documentData, fileName } = req.body;

    // Validate input
    if (!templateType || !documentData) {
      return res.status(400).json({ error: 'Missing templateType or documentData' });
    }

    // Create document record
    const documentId = uuidv4();
    const document = {
      id: documentId,
      templateType,
      status: 'queued',
      created_at: new Date().toISOString(),
      error_reason: null,
      file_url: null,
      fileName: fileName || `${templateType}-${Date.now()}.pdf`
    };

    // Store in memory
    documents.set(documentId, document);

    // Simulate async processing
    setTimeout(() => {
      const doc = documents.get(documentId);
      if (doc) {
        doc.status = 'processing';
      }
    }, 1000);

    setTimeout(() => {
      const doc = documents.get(documentId);
      if (doc) {
        doc.status = 'completed';
        doc.file_url = `https://example-s3-bucket.s3.amazonaws.com/${templateType}/${documentId}.pdf`;
      }
    }, 3000);

    res.status(201).json({
      id: documentId,
      status: 'queued',
      message: 'Document generation started',
      createdAt: document.created_at
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get document by ID
app.get('/api/documents/:id', (req, res) => {
  const document = documents.get(req.params.id);
  
  if (!document) {
    return res.status(404).json({ error: 'Document not found' });
  }

  res.json(document);
});

// List all documents
app.get('/api/documents', (req, res) => {
  const status = req.query.status;
  const limit = parseInt(req.query.limit) || 10;
  const offset = parseInt(req.query.offset) || 0;

  let allDocs = Array.from(documents.values());

  // Filter by status if provided
  if (status) {
    allDocs = allDocs.filter(doc => doc.status === status);
  }

  // Apply pagination
  const paginated = allDocs.slice(offset, offset + limit);

  res.json({
    total: allDocs.length,
    limit,
    offset,
    documents: paginated
  });
});

// Get failed documents (for audit)
app.get('/api/documents/status/failed', (req, res) => {
  const failedDocs = Array.from(documents.values()).filter(
    doc => doc.status === 'failed'
  );

  res.json({
    total: failedDocs.length,
    documents: failedDocs
  });
});

// Queue stats
app.get('/api/documents/queue/stats', (req, res) => {
  const allDocs = Array.from(documents.values());
  const stats = {
    total: allDocs.length,
    queued: allDocs.filter(d => d.status === 'queued').length,
    processing: allDocs.filter(d => d.status === 'processing').length,
    completed: allDocs.filter(d => d.status === 'completed').length,
    failed: allDocs.filter(d => d.status === 'failed').length
  };

  res.json(stats);
});

// Serve demo HTML
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>DocEngine-X - Document Generation Service</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          min-height: 100vh;
          padding: 20px;
        }
        .container {
          max-width: 1200px;
          margin: 0 auto;
        }
        header {
          text-align: center;
          color: white;
          margin-bottom: 40px;
        }
        h1 {
          font-size: 3em;
          margin-bottom: 10px;
          text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
        }
        .subtitle {
          font-size: 1.2em;
          opacity: 0.9;
        }
        .content {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 30px;
          margin-bottom: 30px;
        }
        .card {
          background: white;
          border-radius: 10px;
          padding: 30px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        }
        .card h2 {
          color: #667eea;
          margin-bottom: 20px;
          font-size: 1.5em;
        }
        .form-group {
          margin-bottom: 20px;
        }
        label {
          display: block;
          margin-bottom: 8px;
          color: #333;
          font-weight: 500;
        }
        select, input, textarea {
          width: 100%;
          padding: 10px;
          border: 2px solid #ddd;
          border-radius: 5px;
          font-size: 1em;
          transition: border-color 0.3s;
        }
        select:focus, input:focus, textarea:focus {
          outline: none;
          border-color: #667eea;
        }
        button {
          width: 100%;
          padding: 12px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 5px;
          font-size: 1em;
          font-weight: 600;
          cursor: pointer;
          transition: transform 0.2s;
        }
        button:hover {
          transform: translateY(-2px);
        }
        button:active {
          transform: translateY(0);
        }
        .status-badge {
          display: inline-block;
          padding: 5px 15px;
          border-radius: 20px;
          font-size: 0.9em;
          font-weight: 600;
          margin-right: 10px;
        }
        .status-queued { background: #fff3cd; color: #856404; }
        .status-processing { background: #d1ecf1; color: #0c5460; }
        .status-completed { background: #d4edda; color: #155724; }
        .status-failed { background: #f8d7da; color: #721c24; }
        .document-item {
          background: #f9f9f9;
          padding: 15px;
          margin-bottom: 15px;
          border-radius: 5px;
          border-left: 4px solid #667eea;
        }
        .document-id {
          font-family: monospace;
          font-size: 0.9em;
          color: #666;
          word-break: break-all;
        }
        .stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 15px;
          margin-bottom: 30px;
        }
        .stat-box {
          background: white;
          padding: 20px;
          border-radius: 10px;
          text-align: center;
          box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        }
        .stat-number {
          font-size: 2.5em;
          color: #667eea;
          font-weight: bold;
        }
        .stat-label {
          color: #666;
          margin-top: 10px;
        }
        .message {
          padding: 15px;
          border-radius: 5px;
          margin-bottom: 20px;
        }
        .message.success { background: #d4edda; color: #155724; border: 1px solid #c3e6cb; }
        .message.error { background: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; }
        .message.info { background: #d1ecf1; color: #0c5460; border: 1px solid #bee5eb; }
        textarea { height: 150px; font-family: monospace; font-size: 0.9em; }
        @media (max-width: 768px) {
          .content { grid-template-columns: 1fr; }
          .stats { grid-template-columns: 1fr 1fr; }
          h1 { font-size: 2em; }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <header>
          <h1>📄 DocEngine-X</h1>
          <p class="subtitle">Professional PDF/DOCX Generation Service</p>
        </header>

        <div class="stats">
          <div class="stat-box">
            <div class="stat-number" id="totalCount">0</div>
            <div class="stat-label">Total Documents</div>
          </div>
          <div class="stat-box">
            <div class="stat-number" id="queuedCount">0</div>
            <div class="stat-label">Queued</div>
          </div>
          <div class="stat-box">
            <div class="stat-number" id="processingCount">0</div>
            <div class="stat-label">Processing</div>
          </div>
          <div class="stat-box">
            <div class="stat-number" id="completedCount">0</div>
            <div class="stat-label">Completed</div>
          </div>
        </div>

        <div class="content">
          <div class="card">
            <h2>🚀 Generate Document</h2>
            <div id="message"></div>
            <form id="generateForm">
              <div class="form-group">
                <label for="templateType">Template Type:</label>
                <select id="templateType" required>
                  <option value="invoice">Invoice</option>
                  <option value="report">Report</option>
                  <option value="certificate">Certificate</option>
                </select>
              </div>
              <div class="form-group">
                <label for="fileName">File Name:</label>
                <input type="text" id="fileName" placeholder="e.g., document.pdf">
              </div>
              <div class="form-group">
                <label for="documentData">Document Data (JSON):</label>
                <textarea id="documentData" required>{"customerName": "John Doe", "invoiceNumber": "INV-001", "total": 100}</textarea>
              </div>
              <button type="submit">Generate Document</button>
            </form>
          </div>

          <div class="card">
            <h2>📋 Recent Documents</h2>
            <div id="documentsList"></div>
          </div>
        </div>
      </div>

      <script>
        const API_BASE = '/api';
        let allDocuments = [];

        // Generate document
        document.getElementById('generateForm').addEventListener('submit', async (e) => {
          e.preventDefault();
          const messageDiv = document.getElementById('message');
          
          try {
            const response = await fetch(API_BASE + '/documents/generate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                templateType: document.getElementById('templateType').value,
                fileName: document.getElementById('fileName').value || undefined,
                documentData: JSON.parse(document.getElementById('documentData').value)
              })
            });

            if (!response.ok) throw new Error('Failed to generate document');
            
            const data = await response.json();
            messageDiv.className = 'message success';
            messageDiv.innerHTML = \`✓ Document queued! ID: <code>\${data.id}</code>\`;
            
            document.getElementById('generateForm').reset();
            loadDocuments();
          } catch (error) {
            messageDiv.className = 'message error';
            messageDiv.innerHTML = \`✗ Error: \${error.message}\`;
          }
        });

        // Load documents
        async function loadDocuments() {
          try {
            const response = await fetch(API_BASE + '/documents?limit=10');
            const data = await response.json();
            allDocuments = data.documents;
            updateStats();
            renderDocuments();
          } catch (error) {
            console.error('Error loading documents:', error);
          }
        }

        // Update stats
        function updateStats() {
          const stats = {
            total: allDocuments.length,
            queued: allDocuments.filter(d => d.status === 'queued').length,
            processing: allDocuments.filter(d => d.status === 'processing').length,
            completed: allDocuments.filter(d => d.status === 'completed').length
          };

          document.getElementById('totalCount').textContent = stats.total;
          document.getElementById('queuedCount').textContent = stats.queued;
          document.getElementById('processingCount').textContent = stats.processing;
          document.getElementById('completedCount').textContent = stats.completed;
        }

        // Render documents
        function renderDocuments() {
          const list = document.getElementById('documentsList');
          if (allDocuments.length === 0) {
            list.innerHTML = '<p style="color: #999;">No documents yet</p>';
            return;
          }

          list.innerHTML = allDocuments.map(doc => \`
            <div class="document-item">
              <div style="margin-bottom: 10px;">
                <strong>\${doc.templateType.toUpperCase()}</strong>
                <span class="status-badge status-\${doc.status}">\${doc.status.toUpperCase()}</span>
              </div>
              <div class="document-id">ID: \${doc.id}</div>
              <div style="color: #999; font-size: 0.9em; margin-top: 8px;">
                Created: \${new Date(doc.created_at).toLocaleString()}
              </div>
              \${doc.file_url ? \`<div style="margin-top: 8px;"><a href="\${doc.file_url}" target="_blank" style="color: #667eea;">📥 Download</a></div>\` : ''}
            </div>
          \`).join('');
        }

        // Auto-refresh every 2 seconds
        setInterval(loadDocuments, 2000);
        loadDocuments();
      </script>
    </body>
    </html>
  `);
});

// Start server
app.listen(PORT, async () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║         DocEngine-X Demo Server Running Successfully      ║
╠════════════════════════════════════════════════════════════╣
║                                                            ║
║  🌐 Web Interface:  http://localhost:${PORT}
║  📡 API Health:     http://localhost:${PORT}/health
║  📚 API Docs:       See API_EXAMPLES.http                ║
║                                                            ║
║  This is a simplified demo version that doesn't require   ║
║  PostgreSQL. Full production version uses the full stack. ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
  `);

  try {
    // Try to connect to Redis
    await redisClient.connect();
    console.log('✓ Connected to Redis');
  } catch (error) {
    console.log('⚠ Redis not available - using in-memory storage');
  }
});
