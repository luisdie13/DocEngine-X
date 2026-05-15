const { Worker } = require('bullmq');
const redis = require('redis');
const dotenv = require('dotenv');
const pino = require('pino');
const { execute, getOne } = require('../database/connection');
const { generatePDF } = require('./documentGenerator');
const { uploadToS3 } = require('../services/s3Service');

dotenv.config();

const logger = pino({
  level: process.env.LOG_LEVEL || 'debug',
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true
    }
  }
});

// Redis connection
const redisConnection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
};

// Create worker
const worker = new Worker('document-generation', async (job) => {
  const { documentId, documentData, templateType } = job.data;
  const startTime = Date.now();

  try {
    logger.info(`Processing job ${job.id}: documentId=${documentId}, templateType=${templateType}`);

    // Update status to processing
    await updateDocumentStatus(documentId, 'processing');

    // Generate PDF
    logger.info(`Generating PDF for document ${documentId}`);
    const pdfBuffer = await generatePDF(documentData, templateType);

    // Upload to S3
    logger.info(`Uploading PDF to S3 for document ${documentId}`);
    const fileUrl = await uploadToS3(documentId, pdfBuffer, templateType);

    // Update document with completion details
    const generationTimeMs = Date.now() - startTime;
    const updateQuery = `
      UPDATE public_documents
      SET status = 'completed',
          file_url = $1,
          completed_at = CURRENT_TIMESTAMP,
          file_size = $2,
          generation_time_ms = $3
      WHERE id = $4
      RETURNING *;
    `;

    const result = await execute(updateQuery, [
      fileUrl,
      pdfBuffer.length,
      generationTimeMs,
      documentId,
    ]);

    logger.info(`Document ${documentId} generated successfully in ${generationTimeMs}ms`);

    return {
      success: true,
      documentId,
      fileUrl,
      generationTimeMs,
    };
  } catch (error) {
    logger.error(`Error processing document ${documentId}:`, error);

    // Update status to failed with error reason
    const errorReason = error.message || 'Unknown error occurred';
    await updateDocumentStatus(documentId, 'failed', errorReason);

    throw error;
  }
}, {
  connection: redisConnection,
  concurrency: 3, // Process 3 documents in parallel
});

// Worker event listeners
worker.on('ready', () => {
  logger.info('Worker ready and listening for jobs');
});

worker.on('completed', (job) => {
  logger.info(`Job ${job.id} completed`);
});

worker.on('failed', (job, err) => {
  logger.error(`Job ${job.id} failed: ${err.message}`);
});

worker.on('error', (err) => {
  logger.error('Worker error:', err);
});

// Helper function to update document status
async function updateDocumentStatus(documentId, status, errorReason = null) {
  try {
    let query;
    let params;

    if (errorReason) {
      query = `
        UPDATE public_documents
        SET status = $1, error_reason = $2
        WHERE id = $3
        RETURNING *;
      `;
      params = [status, errorReason, documentId];
    } else {
      query = `
        UPDATE public_documents
        SET status = $1
        WHERE id = $2
        RETURNING *;
      `;
      params = [status, documentId];
    }

    await execute(query, params);
    logger.info(`Document ${documentId} status updated to ${status}`);
  } catch (error) {
    logger.error(`Failed to update document status for ${documentId}:`, error);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down worker gracefully');
  await worker.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down worker gracefully');
  await worker.close();
  process.exit(0);
});

logger.info('Document generation worker started');

module.exports = { worker };
