# DocEngine-X Quick Start Guide 🚀

Get DocEngine-X running in 5 minutes!

## Option 1: Docker (Recommended) ⚡

### Requirements
- Docker Desktop installed
- 4GB RAM available

### Steps

1. **Clone and navigate**
```bash
cd docengine-x
```

2. **Copy environment file**
```bash
cp .env.example .env
```

3. **Start all services**
```bash
docker-compose up --build
```

4. **Wait for startup**
```
✓ PostgreSQL ready
✓ Redis ready
✓ API running on http://localhost:3001
✓ Worker processing jobs
```

5. **Test the API**
```bash
curl -X POST http://localhost:3001/api/documents/generate \
  -H "Content-Type: application/json" \
  -d '{
    "templateType": "invoice",
    "documentData": {
      "invoiceNumber": "TEST-001",
      "customerName": "Test Customer",
      "items": [
        {"description": "Service", "quantity": 1, "unitPrice": 100, "total": 100}
      ],
      "subtotal": 100,
      "total": 100
    }
  }'
```

6. **Check status**
```bash
# Get document details
curl http://localhost:3001/api/documents/{document-id}

# View queue stats
curl http://localhost:3001/api/documents/queue/stats
```

## Option 2: Local Development 💻

### Requirements
- Node.js 18+
- PostgreSQL 15+
- Redis 7+

### Steps

1. **Install dependencies**
```bash
npm install
```

2. **Set up database**
```bash
# Create database
createdb docengine_x

# Load schema
psql -U postgres -d docengine_x -f database.sql
```

3. **Configure environment**
```bash
cp .env.example .env
# Edit .env with your local settings
```

4. **Start services in separate terminals**

Terminal 1 - API Server:
```bash
npm run dev
```

Terminal 2 - Worker:
```bash
npm run worker:dev
```

5. **Test the API** (same as above)

## Common Tasks 📋

### View Logs
```bash
# Docker
docker-compose logs -f api
docker-compose logs -f worker
docker-compose logs -f postgres

# Local
# Check console where services are running
```

### Stop Services
```bash
# Docker
docker-compose down

# Local
# Press Ctrl+C in each terminal
```

### Reset Database
```bash
# Docker
docker-compose exec postgres psql -U postgres -d docengine_x -f /docker-entrypoint-initdb.d/init.sql

# Local
psql -U postgres -d docengine_x -f database.sql
```

### View Database
```bash
# Docker
docker-compose exec postgres psql -U postgres -d docengine_x

# Local
psql -U postgres -d docengine_x
```

### List Documents
```bash
curl http://localhost:3001/api/documents
```

### View Failed Documents
```bash
curl http://localhost:3001/api/documents/status/failed
```

## API Examples 📚

### Generate Invoice
```bash
curl -X POST http://localhost:3001/api/documents/generate \
  -H "Content-Type: application/json" \
  -d '{
    "templateType": "invoice",
    "fileName": "INV-2026-001.pdf",
    "documentData": {
      "invoiceNumber": "INV-2026-001",
      "customerName": "ACME Corp",
      "customerEmail": "billing@acme.com",
      "customerPhone": "+1 (555) 123-4567",
      "customerAddress": "123 Business St, City, State 12345",
      "items": [
        {
          "description": "Consulting Services",
          "details": "Professional consultation",
          "quantity": 10,
          "unitPrice": 150,
          "total": 1500
        },
        {
          "description": "Development Work",
          "details": "Custom development",
          "quantity": 40,
          "unitPrice": 125,
          "total": 5000
        }
      ],
      "subtotal": 6500,
      "taxRate": 10,
      "tax": 650,
      "total": 7150,
      "createdAt": "2026-04-19T10:00:00Z",
      "dueDate": "2026-05-19T10:00:00Z",
      "notes": "Payment due within 30 days. Thank you for your business!"
    }
  }'
```

### Get Document Status
```bash
# Replace {document-id} with actual ID
curl http://localhost:3001/api/documents/550e8400-e29b-41d4-a716-446655440000
```

### List All Documents (Paginated)
```bash
curl "http://localhost:3001/api/documents?limit=10&offset=0&status=completed"
```

### Queue Statistics
```bash
curl http://localhost:3001/api/documents/queue/stats
```

## Troubleshooting 🔧

| Issue | Solution |
|-------|----------|
| Port 3001 already in use | Change `SERVER_PORT` in `.env` |
| PostgreSQL connection failed | Check DB credentials in `.env` |
| Redis connection failed | Ensure Redis is running and accessible |
| Worker not processing | Check Redis connection and logs |
| PDF generation fails | Verify template exists in `src/templates/` |
| S3 upload fails | Check AWS credentials and S3 bucket exists |

## Next Steps 📖

1. **Read Full Documentation**: See `README.md`
2. **Add More Templates**: Create `src/templates/report.hbs` and `certificate.hbs`
3. **Frontend Integration**: Build React dashboard for document management
4. **Production Deployment**: Configure HTTPS, rate limiting, and monitoring

## Help & Support 💬

- Check logs: `docker-compose logs -f`
- Review API docs in `README.md`
- Inspect database: `docker-compose exec postgres psql`
- Monitor queue: `curl http://localhost:3001/api/documents/queue/stats`

---

**Ready to generate some documents?** 🎉

First document generated in 5 minutes or less!
