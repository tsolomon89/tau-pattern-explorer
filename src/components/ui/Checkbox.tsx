interface CheckboxProps {
  label: string;
  checked: boolean;
  onChange: () => void;
  id?: string;
}

export function Checkbox({ label, checked, onChange, id }: CheckboxProps) {
  return (
    <label htmlFor={id} className="checkbox-wrapper">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="checkbox-field"
      />
      <span className="input-label">{label}</span>
    </label>
  );
}
