export default function FaceAuthInstructions() {
  return (
    <div className="rounded-xl border border-[#DDE6E2] bg-white p-4 space-y-2 text-xs text-[#4B635B] shadow-xs">
      <p className="font-semibold text-[#06231A]">Verification Tips</p>
      <ul className="space-y-1">
        <li>• Ensure even front lighting without harsh backlight.</li>
        <li>• Remove sunglasses or obstructions covering your eyes.</li>
        <li>• Follow the on-screen liveness instruction when capturing.</li>
        <li>• Password login remains available anytime as an alternative.</li>
      </ul>
    </div>
  );
}
