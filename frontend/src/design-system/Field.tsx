import {
  type ComponentProps,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useId,
  useState,
} from 'react';
import { Button } from './Button';
import styles from './Field.module.css';

interface Common {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
}

interface ControlProps {
  id: string;
  className: string | undefined;
  'aria-invalid': boolean | undefined;
  'aria-describedby': string | undefined;
}

/** Connects the label, the hint and the error with the control for assistive technology. */
function Field({
  id,
  label,
  hint,
  error,
  optional,
  children,
}: Common & { id?: string; children: (control: ControlProps) => ReactNode }) {
  const generated = useId();
  const controlId = id ?? generated;
  const describedBy = [hint && `${controlId}-hint`, error && `${controlId}-error`]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={controlId}>
        {label} {optional && <span className={styles.optional}>(optional)</span>}
      </label>
      {hint && (
        <p id={`${controlId}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      {children({
        id: controlId,
        className: styles.control,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy || undefined,
      })}
      {error && (
        <p id={`${controlId}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({
  label,
  hint,
  error,
  optional,
  id,
  ...rest
}: Common & InputHTMLAttributes<HTMLInputElement> & Pick<ComponentProps<'input'>, 'ref'>) {
  return (
    <Field {...{ label, hint, error, optional, id }}>
      {(control) => <input type="text" {...rest} {...control} />}
    </Field>
  );
}

export function PasswordField({
  label,
  hint,
  error,
  id,
  ...rest
}: Common & InputHTMLAttributes<HTMLInputElement> & Pick<ComponentProps<'input'>, 'ref'>) {
  const [visible, setVisible] = useState(false);
  return (
    <Field {...{ label, hint, error, id }}>
      {(control) => (
        <div className={styles.withButton}>
          <input
            autoCapitalize="none"
            spellCheck={false}
            {...rest}
            {...control}
            type={visible ? 'text' : 'password'}
          />
          <Button
            variant="secondary"
            aria-label={visible ? 'Hide password' : 'Show password'}
            onClick={() => setVisible(!visible)}
          >
            {visible ? 'Hide' : 'Show'}
          </Button>
        </div>
      )}
    </Field>
  );
}

export function TextArea({
  label,
  hint,
  error,
  optional,
  id,
  ...rest
}: Common & TextareaHTMLAttributes<HTMLTextAreaElement> & Pick<ComponentProps<'textarea'>, 'ref'>) {
  return (
    <Field {...{ label, hint, error, optional, id }}>
      {(control) => <textarea {...rest} {...control} />}
    </Field>
  );
}

export function SelectField({
  label,
  hint,
  error,
  optional,
  id,
  ...rest
}: Common & SelectHTMLAttributes<HTMLSelectElement> & Pick<ComponentProps<'select'>, 'ref'>) {
  return (
    <Field {...{ label, hint, error, optional, id }}>
      {(control) => <select {...rest} {...control} />}
    </Field>
  );
}
