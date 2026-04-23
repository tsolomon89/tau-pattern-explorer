import type { InputHTMLAttributes, SelectHTMLAttributes } from 'react';

interface BaseInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

interface SelectOption {
  value: string;
  label: string;
}

interface SelectInputProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  type: 'select';
  options: readonly SelectOption[];
}

type InputFieldProps = (BaseInputProps | SelectInputProps);

/**
 * Polymorphic form input: renders <select> when type="select", otherwise <input>.
 * Wrapped with a label via composition.
 */
export function InputField(props: InputFieldProps) {
  if ('type' in props && props.type === 'select') {
    const { label, options, type: _, ...selectProps } = props as SelectInputProps;
    return (
      <div className="input-field-wrapper">
        <label className="input-label">{label}</label>
        <select {...selectProps} className="input-field">
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>
    );
  }

  const { label, ...inputProps } = props as BaseInputProps;
  return (
    <div className="input-field-wrapper">
      <label className="input-label">{label}</label>
      <input {...inputProps} className="input-field" />
    </div>
  );
}
