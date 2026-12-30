import { z } from 'zod';
import { SelectField, TextArea, TextField } from '../../../design-system/Field';
import type { OwnProfile } from '../../../shared/api/identity';
import form from './Form.module.css';
import { useStates } from './reference';

export const detailsSchema = z.object({
  displayName: z.string().trim().min(1, 'Enter your name.').max(80, 'Use 80 characters or fewer.'),
  headline: z.string().trim().max(120, 'Use 120 characters or fewer.'),
  summary: z.string().trim().max(2000, 'Use 2,000 characters or fewer.'),
  city: z.string().trim().max(80, 'Use 80 characters or fewer.'),
  state: z.string(),
});
export type Details = z.infer<typeof detailsSchema>;

export const detailsOf = (profile: OwnProfile): Details => ({
  displayName: profile.displayName,
  headline: profile.headline ?? '',
  summary: profile.summary ?? '',
  city: profile.city ?? '',
  state: profile.state ?? '',
});

type FieldFor = (name: keyof Details) => object;

/** The same fields in onboarding and in Edit profile. */
export function DetailsFields({ field, withSummary }: { field: FieldFor; withSummary: boolean }) {
  const states = useStates();
  return (
    <>
      <TextField label="Full name" autoComplete="name" {...field('displayName')} />
      <TextField
        label="Headline"
        optional
        hint="What you do, in a few words. For example: Data analyst for nonprofits"
        {...field('headline')}
      />
      {withSummary && (
        <TextArea
          label="Introduction"
          optional
          hint="Up to 2,000 characters."
          rows={6}
          {...field('summary')}
        />
      )}
      <div className={form.pair}>
        <TextField label="City" optional autoComplete="address-level2" {...field('city')} />
        {/* The key lets the saved choice appear once the list has arrived. */}
        <SelectField
          key={states.isSuccess ? 'ready' : 'waiting'}
          label="State"
          optional
          autoComplete="address-level1"
          {...field('state')}
        >
          <option value="">Not shown</option>
          {states.data?.map(({ code, name }) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </SelectField>
      </div>
    </>
  );
}
