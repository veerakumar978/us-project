import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useState } from 'react';
import {
  type DefaultValues,
  type FieldPath,
  type FieldValues,
  type SubmitErrorHandler,
  type SubmitHandler,
  useForm,
} from 'react-hook-form';
import type { z } from 'zod';
import type { Problem } from '../../../design-system/ErrorSummary';
import { ApiError } from '../../../shared/api/client';

/**
 * A form that is checked in the browser for quick help and by the server for certainty. Problems
 * from both appear in the same places: beside the field and in one summary.
 */
export function useServerForm<T extends FieldValues>(options: {
  schema: z.ZodType<T, T>;
  defaultValues: DefaultValues<T>;
  save: (values: T) => Promise<unknown>;
  /** Handles an answer itself and returns true, or leaves it to the summary. */
  onRefused?: (error: ApiError) => boolean;
}) {
  // Locked at once, because the visible busy state arrives too late to stop a fast second press.
  // It stays locked after success, when the page is about to change.
  const sending = useRef(false);
  const [problems, setProblems] = useState<Problem[]>([]);
  const form = useForm<T>({
    resolver: zodResolver(options.schema),
    defaultValues: options.defaultValues,
    shouldFocusError: false, // the summary takes the focus
  });

  const save: SubmitHandler<T> = async (values) => {
    setProblems([]);
    try {
      await options.save(values);
    } catch (error) {
      sending.current = false;
      if (!(error instanceof ApiError)) throw error;
      if (options.onRefused?.(error)) return;
      const known = error.fieldErrors.filter(({ field }) => field in form.getValues());
      for (const { field, message } of known) form.setError(field as FieldPath<T>, { message });
      const reference = error.traceId && (error.status ?? 0) >= 500;
      setProblems(
        known.length > 0
          ? known.map(({ field, message }) => ({ fieldId: field, message }))
          : [{ message: `${error.message}${reference ? ` Reference: ${error.traceId}` : ''}` }],
      );
    }
  };

  const refuse: SubmitErrorHandler<T> = (errors) => {
    sending.current = false;
    setProblems(
      // In the order of the fields on the page.
      Object.keys(options.defaultValues)
        .filter((fieldId) => errors[fieldId])
        .map((fieldId) => ({
          fieldId,
          message: String(errors[fieldId]?.message ?? 'Check this field.'),
        })),
    );
  };

  return {
    form,
    problems,
    busy: form.formState.isSubmitting,
    submit: (event: React.FormEvent) => {
      event.preventDefault();
      if (sending.current) return;
      sending.current = true;
      void form.handleSubmit(save, refuse)(event);
    },
    /** Everything a field needs, including its id, which the summary links to. */
    field: (name: FieldPath<T>) => ({
      ...form.register(name),
      id: name,
      error: form.formState.errors[name]?.message as string | undefined,
    }),
  };
}
