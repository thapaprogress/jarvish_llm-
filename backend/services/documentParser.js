const { PDFParse } = require('pdf-parse');

async function parseDocument(file) {
  const isPdf = file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf');

  if (isPdf) {
    const parser = new PDFParse({ data: file.buffer, verbosityLevel: 0 });
    const result = await parser.getText();
    await parser.destroy();
    return result.text;
  }

  return file.buffer.toString('utf-8');
}

module.exports = { parseDocument };
