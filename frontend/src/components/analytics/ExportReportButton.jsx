import { useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { exportCSV, exportPDF } from '../../services/reportExportService.js';
import Button from '../common/Button.jsx';

export default function ExportReportButton({
  reportType = 'daily',
  startDate,
  endDate,
  onSuccess,
  onError,
}) {
  const [exporting, setExporting] = useState(null); // 'csv' | 'pdf' | null

  const handleExport = async (format) => {
    if (exporting) return;
    setExporting(format);
    onError?.(null);

    try {
      const fn = format === 'csv' ? exportCSV : exportPDF;
      const filename = await fn({ type: reportType, startDate, endDate });
      onSuccess?.(`Downloaded ${filename}`);
    } catch (err) {
      onError?.(err.message || `Failed to export ${format.toUpperCase()}.`);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="secondary"
        size="sm"
        disabled={Boolean(exporting)}
        onClick={() => handleExport('csv')}
      >
        <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
        {exporting === 'csv' ? 'Exporting...' : 'Export CSV'}
      </Button>

      <Button
        variant="primary"
        size="sm"
        disabled={Boolean(exporting)}
        onClick={() => handleExport('pdf')}
      >
        {exporting === 'pdf' ? (
          <Download className="w-4 h-4 animate-bounce" />
        ) : (
          <FileText className="w-4 h-4" />
        )}
        {exporting === 'pdf' ? 'Generating...' : 'Export PDF'}
      </Button>
    </div>
  );
}
