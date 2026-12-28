import FaceBoundingBox from '../camera/FaceBoundingBox.jsx';

export default function ImagePreview({
  previewUrl,
  annotatedUrl,
  showAnnotated,
  result,
}) {
  if (!previewUrl) return null;

  const displaySrc = showAnnotated && annotatedUrl ? annotatedUrl : previewUrl;
  const showOverlay = !showAnnotated && result && result.faces?.length > 0;

  return (
    <div className="rounded-xl border border-[#DDE6E2] bg-white p-4 shadow-xs">
      <div className="relative w-full overflow-hidden rounded-lg bg-[#04261C]/95 flex items-center justify-center">
        <div className="relative inline-block max-w-full">
          <img
            src={displaySrc}
            alt="Uploaded face detection preview"
            className="max-h-[460px] w-auto block rounded-lg"
          />
          {showOverlay && (
            <FaceBoundingBox
              faces={result.faces}
              sourceWidth={result.imageWidth}
              sourceHeight={result.imageHeight}
            />
          )}
        </div>
      </div>
    </div>
  );
}
