const aws = require('aws-sdk');
const dotenv = require('dotenv');
const pino = require('pino');

dotenv.config();

const logger = pino();

// Configure AWS SDK
aws.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1'
});

const s3 = new aws.S3();
const BUCKET_NAME = process.env.AWS_S3_BUCKET || 'docengine-x-documents';

/**
 * Upload file to AWS S3
 * @param {string} documentId - Document ID for file naming
 * @param {Buffer} fileBuffer - File buffer to upload
 * @param {string} templateType - Template type for folder organization
 * @returns {Promise<string>} - S3 file URL
 */
async function uploadToS3(documentId, fileBuffer, templateType) {
  try {
    // Create file name with timestamp
    const timestamp = new Date().toISOString().split('T')[0];
    const fileName = `${templateType}/${timestamp}/${documentId}.pdf`;

    const params = {
      Bucket: BUCKET_NAME,
      Key: fileName,
      Body: fileBuffer,
      ContentType: 'application/pdf',
      ServerSideEncryption: 'AES256',
      Metadata: {
        'document-id': documentId,
        'template-type': templateType,
        'upload-timestamp': new Date().toISOString()
      }
    };

    logger.info(`Uploading file to S3: ${fileName}`);

    const result = await s3.upload(params).promise();

    logger.info(`File uploaded successfully: ${result.Location}`);

    return result.Location;
  } catch (error) {
    logger.error('Failed to upload file to S3:', error);
    throw new Error(`S3 upload failed: ${error.message}`);
  }
}

/**
 * Download file from S3
 * @param {string} fileName - S3 file key
 * @returns {Promise<Buffer>} - File buffer
 */
async function downloadFromS3(fileName) {
  try {
    logger.info(`Downloading file from S3: ${fileName}`);

    const params = {
      Bucket: BUCKET_NAME,
      Key: fileName
    };

    const result = await s3.getObject(params).promise();

    logger.info(`File downloaded successfully`);

    return result.Body;
  } catch (error) {
    logger.error('Failed to download file from S3:', error);
    throw new Error(`S3 download failed: ${error.message}`);
  }
}

/**
 * Delete file from S3
 * @param {string} fileName - S3 file key
 * @returns {Promise<void>}
 */
async function deleteFromS3(fileName) {
  try {
    logger.info(`Deleting file from S3: ${fileName}`);

    const params = {
      Bucket: BUCKET_NAME,
      Key: fileName
    };

    await s3.deleteObject(params).promise();

    logger.info(`File deleted successfully`);
  } catch (error) {
    logger.error('Failed to delete file from S3:', error);
    throw new Error(`S3 delete failed: ${error.message}`);
  }
}

/**
 * Generate signed URL for downloading a file
 * @param {string} fileName - S3 file key
 * @param {number} expirationSeconds - URL expiration time in seconds (default: 3600)
 * @returns {string} - Signed URL
 */
function generateSignedUrl(fileName, expirationSeconds = 3600) {
  try {
    logger.info(`Generating signed URL for: ${fileName}`);

    const params = {
      Bucket: BUCKET_NAME,
      Key: fileName,
      Expires: expirationSeconds
    };

    const url = s3.getSignedUrl('getObject', params);

    logger.info(`Signed URL generated`);

    return url;
  } catch (error) {
    logger.error('Failed to generate signed URL:', error);
    throw new Error(`Failed to generate signed URL: ${error.message}`);
  }
}

/**
 * List files in S3 bucket with optional prefix
 * @param {string} prefix - S3 prefix/folder
 * @returns {Promise<Array>} - List of files
 */
async function listFiles(prefix = '') {
  try {
    logger.info(`Listing files with prefix: ${prefix}`);

    const params = {
      Bucket: BUCKET_NAME,
      Prefix: prefix
    };

    const result = await s3.listObjectsV2(params).promise();

    const files = result.Contents ? result.Contents.map(obj => ({
      key: obj.Key,
      size: obj.Size,
      lastModified: obj.LastModified
    })) : [];

    logger.info(`Found ${files.length} files`);

    return files;
  } catch (error) {
    logger.error('Failed to list files from S3:', error);
    throw new Error(`S3 list failed: ${error.message}`);
  }
}

module.exports = {
  uploadToS3,
  downloadFromS3,
  deleteFromS3,
  generateSignedUrl,
  listFiles
};
