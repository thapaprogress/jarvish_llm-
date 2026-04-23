async function parseDocument(file) {
  const isPdf = file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf');

  if (isPdf) {
    try {
      const pdfParse = require('pdf-parse');
      const result = await pdfParse(file.buffer);
      const cleanText = result.text
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      if (cleanText.length < 20) {
        return 'PDF appears to have very little extractable text. It may be image-based or scanned. Please paste the content as text for better analysis.';
      }
      return cleanText;
    } catch (err) {
      console.error('[PDF] Parse error:', err.message);
      return 'Unable to parse this PDF file. It may be encrypted or image-based. Please paste the content as text, or upload a .txt file instead.';
    }
  }

  const isDocx = file.originalname.toLowerCase().endsWith('.docx');
  if (isDocx) {
    try {
      const JSZip = require('jszip');
      const zip = await JSZip.loadAsync(file.buffer);
      const docXml = await zip.file('word/document.xml')?.async('string');
      if (docXml) {
        const text = docXml
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (text.length > 20) return text;
      }
    } catch (err) {
      console.error('[DOCX] Parse error:', err.message);
    }
    return 'Unable to parse this DOCX file. Please paste the content as text instead.';
  }

  const text = file.buffer.toString('utf-8');
  if (!text.trim()) {
    return 'File appears to be empty. Please upload a file with content.';
  }
  return text;
}

module.exports = { parseDocument };