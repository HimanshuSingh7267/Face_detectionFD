import { useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';

const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export default function ImageUploader({ onSelectFile, onError, disabled = false }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const validateAndEmit = (file) => {
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      onError?.('Unsupported file format. Please upload a JPG, JPEG, PNG, or WEBP image.');
      return;
    }
    if (file.size === 0) {
      onError?.('Selected image file is empty.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      onError?.('Image exceeds the 10 MB upload limit.');
      return;
    }
    onError?.(null);
    onSelectFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = e.dataTransfer?.files?.[0];
    validateAndEmit(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      onClick={() => !disabled && inputRef.current?.click()}
      className={`rounded-xl border-2 border-dashed p-10 text-center transition-colors cursor-pointer bg-white shadow-xs ${
        isDragging
          ? 'border-[#D4AF37] bg-[#FDF8E8]/50'
          : 'border-[#C6D6CE] hover:border-[#064E3B]'
      } ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={(e) => {
          validateAndEmit(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <div className="w-12 h-12 rounded-xl bg-[#EBF5F0] border border-[#C6DED3] flex items-center justify-center mx-auto mb-3">
        <UploadCloud className="w-6 h-6 text-[#047857]" />
      </div>
      <p className="text-sm font-semibold text-[#06231A]">
        Click to upload or drag and drop an image
      </p>
      <p className="text-xs text-[#4B635B] mt-1">
        Supports JPG, JPEG, PNG, WEBP up to 10 MB
      </p>
    </div>
  );
}
