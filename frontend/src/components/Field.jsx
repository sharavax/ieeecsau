import { useId } from "react";

/** A labelled input with its error message. type can also be "textarea" or "select". */
export default function Field({ label, hint, error, type = "text", options, ...input }) {
  const id = useId();
  const props = { id, "aria-invalid": error ? true : undefined, "aria-describedby": error || hint ? `${id}-note` : undefined, ...input };
  return (
    <div className="field-row">
      <label htmlFor={id}>{label}</label>
      {type === "textarea" ? <textarea rows={5} {...props} />
        : type === "select" ? <select {...props}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        : <input type={type} {...props} />}
      {(error || hint) && <p id={`${id}-note`} className={error ? "error" : "hint"}>{error || hint}</p>}
    </div>
  );
}
