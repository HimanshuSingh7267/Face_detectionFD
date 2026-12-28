export default function FaceBoundingBox({
  faces = [],
  sourceWidth = 0,
  sourceHeight = 0,
}) {
  if (!sourceWidth || !sourceHeight || faces.length === 0) {
    return null;
  }

  return (
    <svg
      viewBox={`0 0 ${sourceWidth} ${sourceHeight}`}
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-label="Detected face bounding boxes"
    >
      {faces.map((face, index) => {
        const id = face.faceId || index + 1;
        const pct = Math.round((face.confidence || 0) * 100);
        const label = `Face ${id} · ${pct}%`;
        const labelWidth = Math.max(88, label.length * 8 + 14);
        const labelY = face.y > 26 ? face.y - 24 : face.y + 2;

        return (
          <g key={`${id}-${face.x}-${face.y}`}>
            <rect
              x={face.x}
              y={face.y}
              width={face.width}
              height={face.height}
              fill="rgba(212, 175, 55, 0.10)"
              stroke="#D4AF37"
              strokeWidth={Math.max(2, Math.round(sourceWidth / 320))}
              rx={4}
            />
            <rect
              x={face.x}
              y={labelY}
              width={labelWidth}
              height={22}
              fill="#D4AF37"
              rx={4}
            />
            <text
              x={face.x + 6}
              y={labelY + 15}
              fill="#04261C"
              fontSize={12}
              fontWeight="700"
              fontFamily="system-ui, sans-serif"
            >
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
