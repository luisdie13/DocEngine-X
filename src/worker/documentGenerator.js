const Handlebars = require('handlebars');
const puppeteer = require('puppeteer');
const pino = require('pino');
const fs = require('fs').promises;
const path = require('path');

const logger = pino();

// Load Handlebars helpers
Handlebars.registerHelper('formatDate', (date) => {
  return new Date(date).toLocaleDateString('es-ES');
});

Handlebars.registerHelper('formatCurrency', (amount) => {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'USD'
  }).format(amount);
});

Handlebars.registerHelper('eq', (a, b) => {
  return a === b;
});

// Template paths
const TEMPLATES_DIR = path.join(__dirname, '../templates');

// Load template file
async function loadTemplate(templateType) {
  try {
    const templatePath = path.join(TEMPLATES_DIR, `${templateType}.hbs`);
    const templateContent = await fs.readFile(templatePath, 'utf-8');
    return templateContent;
  } catch (error) {
    logger.error(`Failed to load template ${templateType}:`, error);
    throw new Error(`Template not found: ${templateType}`);
  }
}

// Compile and render template
async function renderTemplate(templateType, data) {
  try {
    const templateContent = await loadTemplate(templateType);
    const template = Handlebars.compile(templateContent);
    const html = template(data);
    return html;
  } catch (error) {
    logger.error('Failed to render template:', error);
    throw error;
  }
}

// Generate PDF from HTML
async function generatePDF(documentData, templateType) {
  let browser;
  try {
    logger.info(`Generating PDF for template: ${templateType}`);

    // Render template
    const html = await renderTemplate(templateType, documentData);

    // Launch Puppeteer
    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();

    // Set page content
    await page.setContent(html, {
      waitUntil: 'networkidle2'
    });

    // Generate PDF
    const pdfBuffer = await page.pdf({
      format: 'A4',
      margin: {
        top: '20mm',
        right: '20mm',
        bottom: '20mm',
        left: '20mm'
      },
      printBackground: true
    });

    logger.info(`PDF generated successfully, size: ${pdfBuffer.length} bytes`);

    return pdfBuffer;
  } catch (error) {
    logger.error('Failed to generate PDF:', error);
    throw error;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

module.exports = {
  generatePDF,
  renderTemplate,
  loadTemplate
};
