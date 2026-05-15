# DocEngine-X 📄

A professional document generation service for creating PDF/DOCX files from JSON data with real-time processing and public access.

## 🎯 Project Overview

DocEngine-X is a full-stack application that processes document generation requests asynchronously using a queue-based architecture. It provides:

- **API-First Design**: RESTful API for document generation requests
- **Async Processing**: Queue-based task processing using BullMQ and Redis
- **Real-time Updates**: Socket.io integration for live status notifications
- **Cloud Storage**: AWS S3 integration for document storage
- **Professional Templates**: Handlebars-based templates with Puppeteer PDF generation
- **Audit Trail**: Database logging for all document operations
- **Scalable Architecture**: Docker containerization for easy deployment

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Client (Frontend)                       │
│                   React Dashboard                           │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP/WebSocket
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   API Server (Express)                       │
│         ▸ Request Validation                                │
│         ▸ Database Operations                               │
│         ▸ Real-time Notifications (Socket.io)              │
└────────────────────────┬────────────────────────────────────┘
                         │ Job Queue (BullMQ)
                         ▼
┌────────────┬──────────────────────┬──────────────────┐
│  Redis     │  PostgreSQL          │  AWS S3          │
│  (Queue)   │  (Data Storage)      │  (File Storage)  │
└────────────┴──────────────────────┴──────────────────┘
                         ▲
                         │ Job Processing
┌─────────────────────────────────────────────────────────────┐
│                   Worker Process                            │
│         ▸ PDF Generation (Puppeteer)                       │
│         ▸ Template Rendering (Handlebars)                  │
│         ▸ File Upload to S3                                │
└─────────────────────────────────────────────────────────────┘
```

## 🛠️ Technology Stack

### Backend
- **Express.js** - Web framework
- **Node.js** - Runtime environment
- **PostgreSQL** - Relational database
- **Redis** - In-memory cache and message broker
- **BullMQ** - Job queue management

### Document Generation
- **Handlebars** - Template engine
- **Puppeteer** - PDF generation
- **AWS SDK** - Cloud storage integration

### Real-time Communication
- **Socket.io** - WebSocket communication

### Infrastructure
- **Docker** - Containerization
- **Docker Compose** - Orchestration

## 📋 Project Structure

```
docengine-x/
├── src/
│   ├── index.js                 # Main server file
│   ├── database/
│   │   └── connection.js        # Database pool management
│   ├── routes/
│   │   └── documents.js         # API routes
│   ├── services/
│   │   └── s3Service.js         # AWS S3 integration
│   ├── queue/
│   │   └── queueManager.js      # BullMQ configuration
│   ├── worker/
│   │   ├── processor.js         # Worker process
│   │   └── documentGenerator.js # PDF generation logic
│   └── templates/
│       ├── invoice.hbs          # Invoice template
│       ├── report.hbs           # Report template
│       └── certificate.hbs      # Certificate template
├── database.sql                 # Database schema
├── docker-compose.yml           # Docker services
├── Dockerfile.api               # API container
├── Dockerfile.worker            # Worker container
├── package.json                 # Dependencies
├── .env.example                 # Environment template
└── README.md                    # This file
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ (for local development)
- Docker & Docker Compose (for containerized deployment)
- PostgreSQL 15+ (if running locally)
- Redis 7+ (if running locally)
- AWS S3 credentials (optional, for S3 integration)

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd docengine-x
```

2. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. **Install dependencies**
```bash
npm install
```

4. **Set up the database**
```bash
# If using Docker
docker-compose up postgres
psql -h localhost -U postgres -d docengine_x -f database.sql

# If using local PostgreSQL
psql -U postgres -f database.sql
```

### Development

**Local Development (without Docker)**

1. Start PostgreSQL and Redis (ensure they're installed and running)

2. Start the API server:
```bash
npm run dev
```

3. In another terminal, start the worker:
```bash
npm run worker:dev
```

4. API will be available at `http://localhost:3001`

**Docker Development**

```bash
# Build and start all services
docker-compose up --build

# View logs
docker-compose logs -f api worker

# Stop services
docker-compose down
```

## 📚 API Documentation

### Base URL
```
http://localhost:3001/api
```

### Endpoints

#### 1. Generate Document
```http
POST /documents/generate
Content-Type: application/json

{
  "templateType": "invoice",
  "fileName": "INV-001.pdf",
  "documentData": {
    "invoiceNumber": "INV-001",
    "customerName": "John Doe",
    "customerEmail": "john@example.com",
    "customerPhone": "+1 (555) 123-4567",
    "customerAddress": "123 Main St, City, State 12345",
    "items": [
      {
        "description": "Service A",
        "quantity": 1,
        "unitPrice": 100,
        "total": 100
      }
    ],
    "subtotal": 100,
    "tax": 10,
    "taxRate": 10,
    "total": 110
  }
}
```

**Response:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "queued",
  "message": "Document generation job queued successfully"
}
```

#### 2. Get Document Details
```http
GET /documents/{id}
```

**Response:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "completed",
  "template_type": "invoice",
  "file_url": "https://s3.amazonaws.com/docengine-x-documents/invoice/2026-04-19/550e8400-e29b-41d4-a716-446655440000.pdf",
  "file_name": "INV-001.pdf",
  "file_size": 45230,
  "generation_time_ms": 2345,
  "created_at": "2026-04-19T13:30:00Z",
  "completed_at": "2026-04-19T13:30:02Z"
}
```

#### 3. List Documents
```http
GET /documents?status=completed&templateType=invoice&limit=20&offset=0
```

#### 4. Get Failed Documents (Audit)
```http
GET /documents/status/failed
```

#### 5. Download Document
```http
GET /documents/{id}/download
```

#### 6. Queue Statistics
```http
GET /documents/queue/stats
```

**Response:**
```json
{
  "waiting": 5,
  "active": 2,
  "completed": 145,
  "failed": 3,
  "delayed": 0
}
```

### WebSocket Events

#### Subscribe to Document Updates
```javascript
socket.emit('subscribe-document', 'document-id');

// Listen for updates
socket.on('document-status-change', (data) => {
  console.log(`Document ${data.documentId} status: ${data.status}`);
});
```

#### Unsubscribe
```javascript
socket.emit('unsubscribe-document', 'document-id');
```

## 📝 Template Variables

### Invoice Template
- `invoiceNumber` - Invoice number
- `customerName` - Customer name
- `customerEmail` - Customer email
- `customerPhone` - Customer phone
- `customerAddress` - Customer address
- `items[]` - Array of items with `description`, `quantity`, `unitPrice`, `total`
- `subtotal` - Subtotal amount
- `tax` - Tax amount
- `taxRate` - Tax percentage
- `discount` - Discount amount (optional)
- `notes` - Additional notes (optional)
- `createdAt` - Document creation date
- `dueDate` - Payment due date

### Handlebars Helpers
- `formatDate(date)` - Formats date to Spanish locale
- `formatCurrency(amount)` - Formats currency in Spanish locale
- `eq(a, b)` - Equality comparison for conditionals

## 🗄️ Database Schema

### Public Documents Table
```sql
CREATE TABLE public_documents (
  id UUID PRIMARY KEY,
  status ENUM ('queued', 'processing', 'completed', 'failed'),
  template_type ENUM ('invoice', 'report', 'certificate'),
  file_url VARCHAR(500),
  error_reason TEXT,
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  completed_at TIMESTAMP,
  document_data JSONB,
  file_name VARCHAR(255),
  file_size INTEGER,
  generation_time_ms INTEGER
);
```

### Document Audit Log
```sql
CREATE TABLE document_audit_log (
  id SERIAL PRIMARY KEY,
  document_id UUID,
  action VARCHAR(50),
  old_status ENUM,
  new_status ENUM,
  timestamp TIMESTAMP
);
```

## ⚙️ Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=docengine_x
DB_USER=postgres
DB_PASSWORD=postgres

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Server
NODE_ENV=development
SERVER_PORT=3001
WORKER_PORT=3002

# AWS S3
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
AWS_REGION=us-east-1
AWS_S3_BUCKET=docengine-x-documents

# Frontend
FRONTEND_URL=http://localhost:3000
API_URL=http://localhost:3001

# Logging
LOG_LEVEL=debug
```

## 🔒 Security Considerations

1. **Environment Variables**: Never commit `.env` files with real credentials
2. **S3 Access**: Use IAM roles for production deployments
3. **API Validation**: All inputs are validated using Joi
4. **CORS**: Configure allowed origins in production
5. **Rate Limiting**: Implement rate limiting for production
6. **SSL/TLS**: Use HTTPS in production

## 📊 Monitoring & Logging

The application uses **Pino** for structured logging:

- **Log Levels**: debug, info, warn, error
- **Output**: Console with pretty formatting (dev), JSON (production)
- **Request Tracking**: Each request is logged with context

View logs:
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f api
```

## 🐛 Troubleshooting

### Database Connection Issues
```bash
# Test connection
docker-compose exec postgres psql -U postgres -d docengine_x -c "SELECT 1"
```

### Redis Connection Issues
```bash
# Test connection
docker-compose exec redis redis-cli ping
```

### Worker Not Processing Jobs
1. Check if Redis is running
2. Check if worker container is healthy
3. Review logs: `docker-compose logs worker`

### PDF Generation Failures
1. Ensure Puppeteer system dependencies are installed
2. Check template file exists in `/src/templates/`
3. Verify JSON data matches template variables

## 📈 Performance Optimization

1. **Database Indexes**: Already configured on status and created_at
2. **Connection Pooling**: PostgreSQL pool size set to 20
3. **Queue Concurrency**: Worker processes 3 documents simultaneously
4. **Caching**: Redis caches frequently accessed data
5. **S3 Optimization**: Files stored by date for better organization

## 📜 License

This project is part of the UI/UX course at Universidad Galileo.

## 👥 Support

For issues or questions, please contact the development team or refer to the project documentation.

---

**Last Updated**: April 19, 2026
**Version**: 1.0.0
