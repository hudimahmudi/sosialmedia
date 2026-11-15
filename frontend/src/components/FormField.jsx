// Membuat label dan input konsisten untuk formulir aplikasi.
export default function FormField({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
  required = false,
  minLength
}) {
  return (
    <label className="block text-sm font-semibold text-neutral-700">
      {label}
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        minLength={minLength}
        className="mt-2 w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm font-normal outline-none transition placeholder:text-neutral-400 focus:border-[#171717] focus:ring-4 focus:ring-[#171717]/10"
      />
    </label>
  );
}
// pada page ini menampilkan label dan input yang konsisten untuk formulir aplikasi. Properti seperti `label`, `value`, `onChange`, `type`, `placeholder`, `required`, dan `minLength` dapat disesuaikan sesuai kebutuhan. Input akan menampilkan gaya yang seragam dengan fokus dan efek transisi.
