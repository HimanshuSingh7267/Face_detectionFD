import { useEffect, useState } from 'react';
import { ScanFace, Eye, Download, RotateCcw } from 'lucide-react';
import { useDetectionContext } from '../context/DetectionContext.jsx';
import {
  detectAnnotatedImage,
  detectFacesInImage,
} from '../services/detectionService.js';
import ImageUploader from '../components/image/ImageUploader.jsx';
import ImagePreview from '../components/image/ImagePreview.jsx';
import DetectionResult from '../components/image/DetectionResult.jsx';
import Button from '../components/common/Button.jsx';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';

export default function ImageDetection() {
  const { refreshHistory } = useDetectionContext();

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [annotatedUrl, setAnnotatedUrl] = useState('');
  const [showAnnotated, setShowAnnotated] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (annotatedUrl) URL.revokeObjectURL(annotatedUrl);
    };
  }, [previewUrl, annotatedUrl]);

  const handleSelectFile = (file) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (annotatedUrl) URL.revokeObjectURL(annotatedUrl);

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setAnnotatedUrl('');
    setShowAnnotated(false);
    setResult(null);
    setError(null);
  };

  const handleDetect = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setError(null);

    try {
      const [jsonRes, imgUrl] = await Promise.all([
        detectFacesInImage(selectedFile),
        detectAnnotatedImage(selectedFile),
      ]);

      const data = jsonRes?.data;
      setResult(data);
      if (annotatedUrl) URL.revokeObjectURL(annotatedUrl);
      setAnnotatedUrl(imgUrl);
      refreshHistory();
    } catch (err) {
      setError(err.message || 'Failed to detect faces.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (annotatedUrl) URL.revokeObjectURL(annotatedUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    setAnnotatedUrl('');
    setShowAnnotated(false);
    setResult(null);
    setError(null);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#06231A]">Image Face Detection</h2>
        <p className="text-sm text-[#4B635B]">
          Upload an image to detect faces, bounding boxes, confidence scores, and processing latency.
        </p>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError(null)} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {!selectedFile ? (
            <ImageUploader
              onSelectFile={handleSelectFile}
              onError={setError}
              disabled={loading}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDE6E2] bg-white px-4 py-3 shadow-xs">
                <span className="text-sm font-medium text-[#06231A] truncate max-w-xs">
                  {selectedFile.name}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleDetect}
                    disabled={loading}
                  >
                    <ScanFace className="w-4 h-4 text-[#E5C158]" />
                    {loading ? 'Detecting...' : 'Detect Faces'}
                  </Button>

                  {annotatedUrl && (
                    <>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setShowAnnotated((prev) => !prev)}
                      >
                        <Eye className="w-4 h-4" />
                        {showAnnotated ? 'SVG Overlay' : 'Server Annotated'}
                      </Button>
                      <a
                        href={annotatedUrl}
                        download={`annotated_${selectedFile.name}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FDF8E8] hover:bg-[#F9EFC9] text-[#8F6A14] border border-[#E8D28A] text-xs font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </a>
                    </>
                  )}

                  <Button variant="ghost" size="sm" onClick={handleReset} disabled={loading}>
                    <RotateCcw className="w-4 h-4" />
                    Clear
                  </Button>
                </div>
              </div>

              {loading && <Loader label="Running MediaPipe face detection..." />}

              <ImagePreview
                previewUrl={previewUrl}
                annotatedUrl={annotatedUrl}
                showAnnotated={showAnnotated}
                result={result}
              />
            </>
          )}
        </div>

        <div>
          {result ? (
            <DetectionResult result={result} />
          ) : (
            <div className="rounded-xl border border-[#DDE6E2] bg-white p-5 text-sm text-[#4B635B] shadow-xs">
              Upload an image and click <span className="text-[#047857] font-semibold">Detect Faces</span> to view bounding-box coordinates and confidence scores.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
