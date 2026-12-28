import { useCallback, useEffect, useState } from 'react';
import {
  Search,
  Trash2,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Video,
} from 'lucide-react';
import {
  clearAllDetections,
  deleteDetectionById,
  fetchDetectionById,
  fetchDetections,
} from '../services/historyService.js';
import { useDetectionContext } from '../context/DetectionContext.jsx';
import Button from '../components/common/Button.jsx';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';

export default function DetectionHistory() {
  const { refreshHistory } = useDetectionContext();

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDetections({
        page,
        limit: 10,
        type: typeFilter || undefined,
        search: search.trim() || undefined,
        sortBy,
        order,
      });
      setItems(data?.items || []);
      setPagination(data?.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Failed to load detection history.');
    } finally {
      setLoading(false);
    }
  }, [page, typeFilter, search, sortBy, order]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleViewDetails = async (id) => {
    setDetailLoading(true);
    try {
      const detail = await fetchDetectionById(id);
      setSelectedRecord(detail);
    } catch (err) {
      setError(err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteDetectionById(id);
      if (selectedRecord?._id === id) setSelectedRecord(null);
      await loadData();
      refreshHistory();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleClearAll = async () => {
    try {
      await clearAllDetections();
      setSelectedRecord(null);
      setPage(1);
      await loadData();
      refreshHistory();
    } catch (err) {
      setError(err.message);
    }
  };

  const executeConfirmedDelete = async () => {
    if (!confirmAction) return;
    const action = confirmAction;
    setConfirmAction(null);

    if (action.type === 'single' && action.id) {
      await handleDelete(action.id);
    } else if (action.type === 'all') {
      await handleClearAll();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#06231A]">Detection History</h2>
          <p className="text-sm text-[#4B635B]">
            Persisted MongoDB detection metadata ({pagination.total} records)
          </p>
        </div>
        {pagination.total > 0 && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setConfirmAction({ type: 'all' })}
          >
            <Trash2 className="w-4 h-4 text-rose-600" />
            Clear All
          </Button>
        )}
      </div>

      <ErrorMessage message={error} onDismiss={() => setError(null)} />

      <div className="grid gap-3 sm:grid-cols-4 rounded-xl border border-[#DDE6E2] bg-white p-4 shadow-xs">
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-[#4B635B] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by source filename or session..."
            className="w-full rounded-lg border border-[#D4E0DA] bg-[#F8FAF9] pl-9 pr-3 py-2 text-sm text-[#06231A] focus:outline-none focus:border-[#064E3B]"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-[#D4E0DA] bg-[#F8FAF9] px-3 py-2 text-sm text-[#06231A] focus:outline-none focus:border-[#064E3B]"
        >
          <option value="">All Types</option>
          <option value="image">Image Detection</option>
          <option value="live">Live Webcam</option>
        </select>

        <select
          value={`${sortBy}:${order}`}
          onChange={(e) => {
            const [sb, ord] = e.target.value.split(':');
            setSortBy(sb);
            setOrder(ord);
            setPage(1);
          }}
          className="rounded-lg border border-[#D4E0DA] bg-[#F8FAF9] px-3 py-2 text-sm text-[#06231A] focus:outline-none focus:border-[#064E3B]"
        >
          <option value="createdAt:desc">Newest First</option>
          <option value="createdAt:asc">Oldest First</option>
          <option value="faceCount:desc">Most Faces</option>
          <option value="processingTime:asc">Fastest Processing</option>
        </select>
      </div>

      <div className="rounded-xl border border-[#DDE6E2] bg-white overflow-hidden shadow-xs">
        {loading ? (
          <Loader label="Loading detection history..." />
        ) : items.length === 0 ? (
          <p className="text-sm text-[#4B635B] text-center py-12">
            No matching detection records found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#DDE6E2] bg-[#F6F8F7] text-xs uppercase text-[#4B635B]">
                <tr>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Faces</th>
                  <th className="px-4 py-3">Avg Confidence</th>
                  <th className="px-4 py-3">Processing</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EEEA]">
                {items.map((item) => (
                  <tr key={item._id} className="hover:bg-[#F6F8F7]">
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold capitalize text-[#047857]">
                        {item.detectionType === 'live' ? (
                          <Video className="w-3.5 h-3.5 text-[#B88A1E]" />
                        ) : (
                          <ImageIcon className="w-3.5 h-3.5 text-[#047857]" />
                        )}
                        {item.detectionType}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#06231A] max-w-xs truncate">
                      {item.sourceName || '—'}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#06231A]">
                      {item.faceCount}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#B88A1E]">
                      {item.confidenceAverage
                        ? `${Math.round(item.confidenceAverage * 100)}%`
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-[#355248]">{item.processingTime} ms</td>
                    <td className="px-4 py-3 text-[#4B635B]">
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <button
                        type="button"
                        onClick={() => handleViewDetails(item._id)}
                        className="p-1.5 rounded-lg text-[#355248] hover:text-[#047857] hover:bg-[#EBF5F0] cursor-pointer"
                        aria-label="View details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAction({ type: 'single', id: item._id })}
                        className="p-1.5 rounded-lg text-[#355248] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        aria-label="Delete record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#4B635B]">
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="w-4 h-4" />
              Prev
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {(selectedRecord || detailLoading) && (
        <div className="fixed inset-0 z-50 bg-[#031E16]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#D4AF37]/40 bg-white shadow-xl p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#06231A]">
                Detection Details
              </h3>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="text-[#4B635B] hover:text-[#06231A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailLoading ? (
              <Loader label="Loading record..." />
            ) : (
              selectedRecord && (
                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F6F8F7] border border-[#E2EAE6] p-4">
                    <div>
                      <span className="text-[#4B635B] block">Type</span>
                      <span className="text-[#06231A] font-semibold capitalize">
                        {selectedRecord.detectionType}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#4B635B] block">Source</span>
                      <span className="text-[#06231A] font-semibold">
                        {selectedRecord.sourceName || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#4B635B] block">Face Count</span>
                      <span className="text-[#047857] font-semibold">
                        {selectedRecord.faceCount}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#4B635B] block">Processing Time</span>
                      <span className="text-[#06231A] font-semibold">
                        {selectedRecord.processingTime} ms
                      </span>
                    </div>
                  </div>

                  {selectedRecord.sessionStats && (
                    <div className="rounded-xl bg-[#F6F8F7] border border-[#E2EAE6] p-4 space-y-1.5">
                      <p className="font-semibold text-[#06231A]">
                        Live Session Summary
                      </p>
                      <p className="text-[#4B635B]">
                        Frames Processed:{' '}
                        <span className="text-[#06231A] font-medium">
                          {selectedRecord.sessionStats.totalFramesProcessed}
                        </span>
                      </p>
                      <p className="text-[#4B635B]">
                        Total Faces Across Frames:{' '}
                        <span className="text-[#06231A] font-medium">
                          {selectedRecord.sessionStats.totalFacesDetected}
                        </span>
                      </p>
                      <p className="text-[#4B635B]">
                        Peak Faces:{' '}
                        <span className="text-[#06231A] font-medium">
                          {selectedRecord.sessionStats.peakFaceCount}
                        </span>
                      </p>
                      <p className="text-[#4B635B]">
                        Status:{' '}
                        <span className="text-[#047857] font-semibold capitalize">
                          {selectedRecord.sessionStats.sessionStatus}
                        </span>
                      </p>
                    </div>
                  )}

                  {selectedRecord.faces?.length > 0 && (
                    <div className="space-y-2">
                      <p className="font-semibold text-[#06231A]">
                        Detected Faces ({selectedRecord.faces.length})
                      </p>
                      {selectedRecord.faces.map((f, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between rounded-lg border border-[#E2EAE6] bg-[#F8FAF9] px-3 py-2"
                        >
                          <span className="text-[#064E3B] font-medium">
                            Face #{f.faceId || idx + 1}
                          </span>
                          <span className="text-[#4B635B]">
                            x={f.x}, y={f.y}, {f.width}×{f.height}
                          </span>
                          <span className="text-[#B88A1E] font-semibold">
                            {Math.round(f.confidence * 100)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}
          </div>
        </div>
      )}

      {confirmAction && (
        <div className="fixed inset-0 z-50 bg-[#031E16]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#D4AF37]/40 bg-white shadow-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#06231A]">
              {confirmAction.type === 'all'
                ? 'Clear All Detection History?'
                : 'Delete Detection Record?'}
            </h3>
            <p className="text-xs text-[#4B635B]">
              {confirmAction.type === 'all'
                ? 'This will permanently delete all your saved detection records from MongoDB.'
                : 'This action cannot be undone.'}
            </p>
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setConfirmAction(null)}
              >
                Cancel
              </Button>
              <Button variant="danger" size="sm" onClick={executeConfirmedDelete}>
                Confirm Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
