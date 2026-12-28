export default function ReportTable({ rows = [], loading }) {
  return (
    <div className="rounded-xl border border-[#DDE6E2] bg-white overflow-hidden shadow-xs">
      {loading ? (
        <div className="h-48 animate-pulse bg-[#EEF3F0]" />
      ) : rows.length === 0 ? (
        <p className="text-sm text-[#4B635B] text-center py-10">
          No report rows available for the selected date range.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#DDE6E2] bg-[#F6F8F7] text-xs uppercase text-[#4B635B]">
              <tr>
                <th className="px-4 py-3">Period</th>
                <th className="px-4 py-3">Total Detections</th>
                <th className="px-4 py-3">Faces Detected</th>
                <th className="px-4 py-3">Image Detections</th>
                <th className="px-4 py-3">Live Sessions</th>
                <th className="px-4 py-3">Avg Processing Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EEEA]">
              {rows.map((row) => (
                <tr key={row.period} className="hover:bg-[#F6F8F7]">
                  <td className="px-4 py-3 font-semibold text-[#047857]">{row.period}</td>
                  <td className="px-4 py-3 text-[#06231A] font-semibold">
                    {row.totalDetections}
                  </td>
                  <td className="px-4 py-3 text-[#B88A1E] font-semibold">
                    {row.totalFacesDetected}
                  </td>
                  <td className="px-4 py-3 text-[#355248]">{row.imageDetections}</td>
                  <td className="px-4 py-3 text-[#355248]">{row.liveSessions}</td>
                  <td className="px-4 py-3 text-[#355248]">
                    {row.averageProcessingTime} ms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
