import { TextareaHTMLAttributes } from 'react';

export interface AutoTextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  wrapperClassName?: string;
}

export function AutoTextarea({
  wrapperClassName = '',
  value,
  placeholder,
  className = '',
  rows = 1,
  ...rest
}: AutoTextareaProps) {
  const textVal = typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  const replicated = textVal.length > 0 ? textVal : String(placeholder ?? ' ');

  return (
    <div
      className={`growable-textarea ${wrapperClassName}`.trim()}
      data-replicated-value={replicated}
    >
      <textarea
        rows={rows}
        value={value}
        placeholder={placeholder}
        className={`textarea-paper textarea-autosize ${className}`.trim()}
        {...rest}
      />
    </div>
  );
}
