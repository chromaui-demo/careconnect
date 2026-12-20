import clsx from 'clsx';
import { Input, Textarea } from '@careconnect/design-system';
import { SaveStatus } from './SaveStatus';
import { useAutosave } from './useAutosave';

export interface AutosaveFieldProps {
  /** Unique field id; also used for the control's DOM id. */
  id: string;
  label: string;
  /** Rail section this field belongs to, for review links. */
  section: string;
  value: string;
  onSave: (value: string) => Promise<void>;
  multiline?: boolean;
  rows?: number;
  hint?: string;
  placeholder?: string;
  /** Disables editing, e.g. while the chart loads or after signing. */
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
}

/** A chart field that saves itself when it changes and says whether the save worked. */
export function AutosaveField({
  id,
  label,
  section,
  value,
  onSave,
  multiline,
  rows = 6,
  hint,
  placeholder,
  disabled,
  readOnly,
  className,
}: AutosaveFieldProps) {
  const { draft, change, commit, status, savedAt, error, dirty } = useAutosave({
    id,
    label,
    section,
    value,
    onSave,
  });
  const controlId = `enc-field-${id}`;
  const statusId = `${controlId}-status`;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const describedBy = [hintId, readOnly ? undefined : statusId].filter(Boolean).join(' ') || undefined;
  const common = {
    id: controlId,
    label,
    value: draft,
    placeholder,
    disabled,
    readOnly,
    fullWidth: true,
    'aria-describedby': describedBy,
    'aria-invalid': status === 'error' ? true : undefined,
    onBlur: () => void commit(),
  } as const;

  return (
    <div className={clsx('cc-enc-field', status === 'error' && 'cc-enc-field--error', className)}>
      {multiline ? (
        <Textarea {...common} rows={rows} onChange={(e) => change(e.target.value)} />
      ) : (
        <Input {...common} onChange={(e) => change(e.target.value)} />
      )}
      <div className="cc-enc-field__footer">
        {hint ? (
          <span id={hintId} className="cc-enc-field__hint">
            {hint}
          </span>
        ) : (
          <span />
        )}
        {!readOnly && (
          <SaveStatus
            id={statusId}
            status={status}
            dirty={dirty}
            savedAt={savedAt}
            error={error}
            onRetry={() => void commit()}
          />
        )}
      </div>
    </div>
  );
}
