import { forwardRef } from 'react';

const selectClasses = 'min-h-12 w-full rounded-lg border border-neutral-400 bg-neutral-100 px-4 py-2 text-neutral-900 focus-visible:border-primary-800 disabled:cursor-not-allowed disabled:opacity-70';

const Select = forwardRef(function Select({
  id,
  name,
  onBlur,
  onChange,
  options,
  required = false,
  value,
  disabled = false,
  describedBy,
  invalid = false,
  placeholder = 'Choose an option',
}, ref) {
  return (
    <select
      aria-describedby={describedBy || undefined}
      aria-invalid={invalid || undefined}
      className={selectClasses}
      disabled={disabled}
      id={id}
      name={name}
      onBlur={onBlur}
      onChange={onChange}
      ref={ref}
      required={required}
      value={value}
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </select>
  );
});

export default Select;
