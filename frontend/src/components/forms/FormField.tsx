import { Upload } from 'lucide-react';
import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

interface BaseFieldProps {
  label: string;
  error?: string;
  required?: boolean;
}

type FormFieldProps = BaseFieldProps & InputHTMLAttributes<HTMLInputElement>;

export function FormField({
  label,
  error,
  required,
  id,
  className = '',
  ...props
}: FormFieldProps) {
  const fieldId = id || label.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-xs font-semibold text-on-surface">
        {label}
        {required && <span className="text-error ml-0.5">*</span>}
      </label>
      <input
        id={fieldId}
        required={required}
        className={`w-full px-3 py-2 text-sm rounded-lg border bg-surface-container-lowest text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${
          error ? 'border-error' : 'border-outline-variant'
        } ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-error">{error}</span>}
    </div>
  );
}

interface SelectOption {
  value: string | number;
  label: string;
}

type SelectFieldProps = BaseFieldProps &
  SelectHTMLAttributes<HTMLSelectElement> & {
    options: SelectOption[];
    placeholder?: string;
  };

export function SelectField({
  label,
  error,
  required,
  options,
  placeholder,
  id,
  className = '',
  ...props
}: SelectFieldProps) {
  const fieldId = id || label.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-xs font-semibold text-on-surface">
        {label}
        {required && <span className="text-error ml-0.5">*</span>}
      </label>
      <select
        id={fieldId}
        required={required}
        className={`w-full px-3 py-2 text-sm rounded-lg border bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${
          error ? 'border-error' : 'border-outline-variant'
        } ${className}`}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <span className="text-xs text-error">{error}</span>}
    </div>
  );
}

type TextareaFieldProps = BaseFieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>;

export function TextareaField({
  label,
  error,
  required,
  id,
  className = '',
  ...props
}: TextareaFieldProps) {
  const fieldId = id || label.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-xs font-semibold text-on-surface">
        {label}
        {required && <span className="text-error ml-0.5">*</span>}
      </label>
      <textarea
        id={fieldId}
        required={required}
        rows={3}
        className={`w-full px-3 py-2 text-sm rounded-lg border bg-surface-container-lowest text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${
          error ? 'border-error' : 'border-outline-variant'
        } ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-error">{error}</span>}
    </div>
  );
}

interface FileUploadProps {
  label: string;
  fileName?: string;
  onFileSelect: (file: File | null) => void;
  accept?: string;
  required?: boolean;
}

export function FileUpload({
  label,
  fileName,
  onFileSelect,
  accept = '.pdf,.png,.jpg,.jpeg',
  required,
}: FileUploadProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-on-surface">
        {label}
        {required && <span className="text-error ml-0.5">*</span>}
      </span>
      <label className="flex items-center gap-3 px-4 py-3 rounded-lg border border-dashed border-outline-variant bg-surface-container-low/40 hover:bg-surface-container-low cursor-pointer transition-colors">
        <Upload className="w-5 h-5 text-primary shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-on-surface truncate">
            {fileName || 'Seleccionar archivo (PDF, PNG, JPG)'}
          </p>
        </div>
        <input
          type="file"
          accept={accept}
          className="sr-only"
          onChange={(e) => onFileSelect(e.target.files?.[0] ?? null)}
        />
      </label>
    </div>
  );
}
