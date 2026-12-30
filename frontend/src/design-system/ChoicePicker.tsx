import { useId, useState } from 'react';
import styles from './ChoicePicker.module.css';
import { TextField } from './Field';

interface ChoicePickerProps {
  /** Lets an error summary move the focus here. */
  id?: string;
  label: string;
  /** Used in the search field, for example "skills". */
  noun: string;
  options: { id: number; name: string }[];
  value: number[];
  onChange: (value: number[]) => void;
  most: number;
  error?: string;
}

/**
 * A searchable list of ordinary checkboxes. Chosen items come first when the page opens, and the
 * order then stays still while the person is choosing.
 */
export function ChoicePicker(props: ChoicePickerProps) {
  const { id, label, noun, options, value, onChange, most, error } = props;
  const [search, setSearch] = useState('');
  const [first] = useState(() => new Set(value));
  const errorId = useId();
  const wanted = search.trim().toLowerCase();
  const chosen = new Set(value);
  const full = value.length >= most;
  const shown = options
    .filter(({ name }) => name.toLowerCase().includes(wanted))
    .sort((a, b) => Number(first.has(b.id)) - Number(first.has(a.id)));

  return (
    <fieldset className={styles.picker} aria-describedby={error ? errorId : undefined}>
      <legend className={styles.legend}>{label}</legend>
      <TextField
        id={id}
        type="search"
        label={`Search ${noun}`}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.preventDefault(); // must not send the form
        }}
      />
      {shown.length > 0 ? (
        <ul className={styles.list}>
          {shown.map((option) => (
            <li key={option.id}>
              <label className={styles.option}>
                <input
                  type="checkbox"
                  checked={chosen.has(option.id)}
                  disabled={full && !chosen.has(option.id)}
                  onChange={(event) =>
                    onChange(
                      event.target.checked
                        ? [...value, option.id]
                        : value.filter((item) => item !== option.id),
                    )
                  }
                />
                {option.name}
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <p>No {noun} match. Try another word.</p>
      )}
      <p className={styles.count} role="status">
        {value.length} of {most} chosen{full ? '. Remove one to choose another.' : ''}
      </p>
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
