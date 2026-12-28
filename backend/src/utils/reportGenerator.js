import PDFDocument from 'pdfkit';

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildReportFilename(reportType, ext, startDate, endDate) {
  const startLabel = startDate ? startDate.slice(0, 10) : 'all';
  const endLabel = endDate ? endDate.slice(0, 10) : new Date().toISOString().slice(0, 10);
  return `facevision-${reportType}-report-${startLabel}-to-${endLabel}.${ext}`;
}

export function generateCsvReport({ reportType, startDate, endDate, rows = [], summary }) {
  const lines = [
    ['FaceVision Analytics Report', reportType.toUpperCase()].map(escapeCsvCell).join(','),
    ['Date Range', `${startDate || 'All Time'} to ${endDate || 'Present'}`]
      .map(escapeCsvCell)
      .join(','),
    ['Total Detections', summary.totalDetections].map(escapeCsvCell).join(','),
    ['Total Faces Detected', summary.totalFacesDetected].map(escapeCsvCell).join(','),
    ['Image Detections', summary.imageDetections].map(escapeCsvCell).join(','),
    ['Live Sessions', summary.liveSessions].map(escapeCsvCell).join(','),
    ['Avg Processing Time (ms)', summary.averageProcessingTime].map(escapeCsvCell).join(','),
    '',
    [
      'Period',
      'Total Detections',
      'Faces Detected',
      'Image Detections',
      'Live Sessions',
      'Avg Processing Time (ms)',
    ]
      .map(escapeCsvCell)
      .join(','),
  ];

  if (rows.length === 0) {
    lines.push('No records found for selected period,,,,,');
  } else {
    for (const row of rows) {
      lines.push(
        [
          row.period,
          row.totalDetections,
          row.totalFacesDetected,
          row.imageDetections,
          row.liveSessions,
          row.averageProcessingTime,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }

  return lines.join('\r\n');
}

export function generatePdfReport({
  reportType,
  startDate,
  endDate,
  summary,
  distribution,
  performance,
  rows = [],
  user,
}) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 45,
      bufferPages: true,
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc
      .fontSize(20)
      .fillColor('#0284c7')
      .text('FaceVision Analytics Report', { align: 'left' });
    doc
      .fontSize(10)
      .fillColor('#475569')
      .text(`Report Type: ${reportType.toUpperCase()}`)
      .text(`Generated: ${new Date().toLocaleString()}`)
      .text(`Date Range: ${startDate || 'All Time'} to ${endDate || 'Present'}`)
      .text(`Account: ${user?.name || 'User'} (${user?.email || ''})`);

    doc.moveDown(1);

    // Summary Section
    doc.fontSize(13).fillColor('#0f172a').text('Summary Statistics');
    doc.moveDown(0.3);
    doc
      .fontSize(10)
      .fillColor('#334155')
      .text(`Total Detections: ${summary.totalDetections}`)
      .text(`Total Faces Detected: ${summary.totalFacesDetected}`)
      .text(
        `Distribution: Image ${distribution.imageDetections} (${distribution.percentages.image}%) | Live ${distribution.liveSessions} (${distribution.percentages.live}%)`
      )
      .text(`Average Faces / Detection: ${summary.averageFacesPerDetection}`)
      .text(`Highest Face Count: ${summary.highestFaceCount}`);

    doc.moveDown(0.8);

    // Performance Section
    doc.fontSize(13).fillColor('#0f172a').text('Performance Metrics');
    doc.moveDown(0.3);
    doc
      .fontSize(10)
      .fillColor('#334155')
      .text(`Average Processing Time: ${performance.averageProcessingTime} ms`)
      .text(
        `Min / Max Processing Time: ${performance.minimumProcessingTime} ms / ${performance.maximumProcessingTime} ms`
      )
      .text(
        `Average Confidence: ${
          performance.averageConfidence !== null
            ? `${Math.round(performance.averageConfidence * 100)}%`
            : 'N/A'
        }`
      );

    doc.moveDown(1);

    // Table Header
    doc.fontSize(13).fillColor('#0f172a').text('Period Breakdown');
    doc.moveDown(0.4);

    const colX = [45, 145, 225, 305, 385, 455];
    const drawTableHeader = () => {
      const y = doc.y;
      doc.fontSize(9).fillColor('#0f172a');
      doc.text('Period', colX[0], y, { width: 95 });
      doc.text('Detections', colX[1], y, { width: 75 });
      doc.text('Faces', colX[2], y, { width: 75 });
      doc.text('Image', colX[3], y, { width: 75 });
      doc.text('Live', colX[4], y, { width: 65 });
      doc.text('Avg ms', colX[5], y, { width: 85 });
      doc.moveDown(0.5);
      doc
        .moveTo(45, doc.y)
        .lineTo(550, doc.y)
        .strokeColor('#cbd5e1')
        .stroke();
      doc.moveDown(0.3);
    };

    drawTableHeader();

    if (rows.length === 0) {
      doc
        .fontSize(10)
        .fillColor('#64748b')
        .text('No detection records found for the selected date range.');
    } else {
      for (const row of rows) {
        if (doc.y > 740) {
          doc.addPage();
          drawTableHeader();
        }
        const y = doc.y;
        doc.fontSize(9).fillColor('#334155');
        doc.text(String(row.period), colX[0], y, { width: 95 });
        doc.text(String(row.totalDetections), colX[1], y, { width: 75 });
        doc.text(String(row.totalFacesDetected), colX[2], y, { width: 75 });
        doc.text(String(row.imageDetections), colX[3], y, { width: 75 });
        doc.text(String(row.liveSessions), colX[4], y, { width: 65 });
        doc.text(`${row.averageProcessingTime} ms`, colX[5], y, { width: 85 });
        doc.moveDown(0.45);
      }
    }

    // Page numbers
    const pageRange = doc.bufferedPageRange();
    for (let i = 0; i < pageRange.count; i += 1) {
      doc.switchToPage(i);
      doc
        .fontSize(8)
        .fillColor('#94a3b8')
        .text(
          `Page ${i + 1} of ${pageRange.count}`,
          45,
          doc.page.height - 35,
          { align: 'center', width: doc.page.width - 90 }
        );
    }

    doc.end();
  });
}
