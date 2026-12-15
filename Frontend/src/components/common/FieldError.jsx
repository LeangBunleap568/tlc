// The red line under a field. Renders nothing when the field is fine, so a form
// can keep it in the markup all the time.
export default function FieldError({ f }) {
  if (!f || !f.msg) return null;

  return (
    <p className="fielderr" id={f.errId} role="alert">
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v6M12 16.5h.01" />
      </svg>
      <span>{f.msg}</span>
    </p>
  );
}
