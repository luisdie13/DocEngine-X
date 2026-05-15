const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getOne, getAll, execute } = require('../database/connection');
const { addDocumentGenerationJob, getJobStatus, getQueueStats } = require('../queue/queueManager');
const Joi = require('joi');

const router = express.Router();

// Validation schema for document creation
const documentSchema = Joi.object({
  templateType: Joi.string().valid('invoice', 'report', 'certificate').required(),
  documentData: Joi.object().required(),
  fileName: Joi.string().optional(),
});

// Create a new document generation request
router.post('/generate', async (req, res) => {
  try {
    const { error, value } = documentSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const { templateType, documentData, fileName } = value;
    const documentId = uuidv4();

    // Insert document record
    const query = `
      INSERT INTO public_documents (id, status, template_type, document_data, file_name)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `;

    const result = await execute(query, [
      documentId,
      'queued',
      templateType,
      JSON.stringify(documentData),
      fileName || `document-${documentId}.pdf`,
    ]);

    const document = result.rows[0];

    // Add job to queue
    await addDocumentGenerationJob(documentId, documentData, templateType);

    // Emit event to connected clients
    req.io.emit('document-created', {
      id: documentId,
      status: 'queued',
      templateType,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({
      id: documentId,
      status: 'queued',
      message: 'Document generation job queued successfully',
    });
  } catch (error) {
    req.logger.error('Error creating document:', error);
    res.status(500).json({ error: 'Failed to create document generation job' });
  }
});

// Get document by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const query = `
      SELECT id, status, template_type, file_url, error_reason, 
             created_at, updated_at, completed_at, file_name, file_size, generation_time_ms
      FROM public_documents
      WHERE id = $1;
    `;

    const document = await getOne(query, [id]);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    res.json(document);
  } catch (error) {
    req.logger.error('Error retrieving document:', error);
    res.status(500).json({ error: 'Failed to retrieve document' });
  }
});

// Get all documents with filters
router.get('/', async (req, res) => {
  try {
    const { status, templateType, limit = 20, offset = 0 } = req.query;

    let query = `
      SELECT id, status, template_type, file_url, error_reason, 
             created_at, updated_at, completed_at, file_name, file_size, generation_time_ms
      FROM public_documents
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      params.push(status);
      query += ` AND status = $${params.length}`;
    }

    if (templateType) {
      params.push(templateType);
      query += ` AND template_type = $${params.length}`;
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2};`;
    params.push(limit, offset);

    const documents = await getAll(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM public_documents WHERE 1=1';
    const countParams = [];

    if (status) {
      countParams.push(status);
      countQuery += ` AND status = $${countParams.length}`;
    }

    if (templateType) {
      countParams.push(templateType);
      countQuery += ` AND template_type = $${countParams.length}`;
    }

    const countResult = await getOne(countQuery, countParams);

    res.json({
      total: parseInt(countResult.total),
      limit: parseInt(limit),
      offset: parseInt(offset),
      documents,
    });
  } catch (error) {
    req.logger.error('Error retrieving documents:', error);
    res.status(500).json({ error: 'Failed to retrieve documents' });
  }
});

// Get document by status (for audit/filtering)
router.get('/status/failed', async (req, res) => {
  try {
    const query = `
      SELECT id, status, template_type, file_url, error_reason, 
             created_at, updated_at, completed_at, file_name
      FROM public_documents
      WHERE status = 'failed'
      ORDER BY created_at DESC;
    `;

    const failedDocuments = await getAll(query, []);

    res.json({
      status: 'failed',
      count: failedDocuments.length,
      documents: failedDocuments,
    });
  } catch (error) {
    req.logger.error('Error retrieving failed documents:', error);
    res.status(500).json({ error: 'Failed to retrieve failed documents' });
  }
});

// Get job status
router.get('/job/:jobId/status', async (req, res) => {
  try {
    const { jobId } = req.params;

    const jobStatus = await getJobStatus(jobId);

    if (!jobStatus) {
      return res.status(404).json({ error: 'Job not found' });
    }

    res.json(jobStatus);
  } catch (error) {
    req.logger.error('Error retrieving job status:', error);
    res.status(500).json({ error: 'Failed to retrieve job status' });
  }
});

// Get queue statistics
router.get('/queue/stats', async (req, res) => {
  try {
    const stats = await getQueueStats();
    res.json(stats);
  } catch (error) {
    req.logger.error('Error retrieving queue stats:', error);
    res.status(500).json({ error: 'Failed to retrieve queue statistics' });
  }
});

// Download document
router.get('/:id/download', async (req, res) => {
  try {
    const { id } = req.params;

    const query = `
      SELECT file_url, file_name, status
      FROM public_documents
      WHERE id = $1 AND status = 'completed';
    `;

    const document = await getOne(query, [id]);

    if (!document) {
      return res.status(404).json({ error: 'Document not found or not completed' });
    }

    // In a real implementation, you would stream the file from S3
    // For now, return the download URL
    res.json({
      downloadUrl: document.file_url,
      fileName: document.file_name,
    });
  } catch (error) {
    req.logger.error('Error downloading document:', error);
    res.status(500).json({ error: 'Failed to download document' });
  }
});

module.exports = router;
