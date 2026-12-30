import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { Button } from '../../../design-system/Button';
import { Message } from '../../../design-system/Message';
import {
  type AvailabilityState,
  type ExperienceLevel,
  formatMoney,
  freelanceApi,
} from '../../../shared/api/freelance';
import { FreelanceShell } from '../components/FreelanceShell';
import styles from '../freelance.module.css';

export function MyServicesPage() {
  const queryClient = useQueryClient();
  const categories = useQuery({
    queryKey: ['freelance', 'categories'],
    queryFn: freelanceApi.categories,
  });
  const ownProfile = useQuery({
    queryKey: ['freelance', 'own-profile'],
    queryFn: freelanceApi.ownProfile,
  });
  const myServices = useQuery({
    queryKey: ['freelance', 'my-services'],
    queryFn: () => freelanceApi.services({ includeOwn: true }),
  });

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // U Available state
  const [availability, setAvailability] = useState<AvailabilityState>('AVAILABLE');
  const [hourlyRate, setHourlyRate] = useState('');
  const [startingPrice, setStartingPrice] = useState('');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('MID');
  const [profileLoaded, setProfileLoaded] = useState(false);

  if (ownProfile.data && !profileLoaded) {
    setAvailability(ownProfile.data.availability);
    setHourlyRate(
      ownProfile.data.hourlyRateCents ? String(ownProfile.data.hourlyRateCents / 100) : '',
    );
    setStartingPrice(
      ownProfile.data.startingPriceCents ? String(ownProfile.data.startingPriceCents / 100) : '',
    );
    setExperienceLevel(ownProfile.data.experienceLevel);
    setProfileLoaded(true);
  }

  // Create Service form
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [basicPrice, setBasicPrice] = useState('350');
  const [basicDays, setBasicDays] = useState('5');
  const [stdPrice, setStdPrice] = useState('750');
  const [stdDays, setStdDays] = useState('9');

  // U Proof Portfolio form
  const [pTitle, setPTitle] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pTools, setPTools] = useState('React, TypeScript');
  const [pUrl, setPUrl] = useState('');

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await freelanceApi.saveOwnProfile({
        availability,
        availableFrom: null,
        hourlyRateCents: hourlyRate ? Math.round(Number(hourlyRate) * 100) : null,
        startingPriceCents: startingPrice ? Math.round(Number(startingPrice) * 100) : null,
        currency: 'USD',
        experienceLevel,
        preferredLanguage: 'English',
      });
      setNotice('U Available status and pricing saved.');
      void queryClient.invalidateQueries({ queryKey: ['freelance'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save availability.');
    }
  }

  async function createService(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const catId = Number(categoryId || categories.data?.items[0]?.id);
    if (!catId) {
      setError('Choose a category.');
      return;
    }
    try {
      await freelanceApi.createService({
        categoryId: catId,
        title: title.trim(),
        description: description.trim(),
        coverTheme: 'teal',
        packages: [
          {
            tier: 'BASIC',
            name: 'Basic',
            priceCents: Math.round(Number(basicPrice) * 100),
            currency: 'USD',
            description: 'Focused starter deliverable package.',
            deliverables: ['Core deliverable', 'Source files'],
            deliveryDays: Number(basicDays),
            revisions: 1,
            extras: [],
          },
          {
            tier: 'STANDARD',
            name: 'Standard',
            priceCents: Math.round(Number(stdPrice) * 100),
            currency: 'USD',
            description: 'Expanded scope with extra revision round.',
            deliverables: ['Expanded deliverable', 'Documentation', 'Handover call'],
            deliveryDays: Number(stdDays),
            revisions: 2,
            extras: [],
          },
        ],
      });
      setTitle('');
      setDescription('');
      setNotice('Service published with Basic and Standard U Price Cards.');
      void queryClient.invalidateQueries({ queryKey: ['freelance'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create service.');
    }
  }

  async function addPortfolio(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await freelanceApi.createPortfolio({
        title: pTitle.trim(),
        description: pDesc.trim(),
        tools: pTools
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        liveUrl: pUrl.trim() || null,
        coverTheme: 'navy',
      });
      setPTitle('');
      setPDesc('');
      setPUrl('');
      setNotice('U Proof portfolio item added to your freelancer profile.');
      void queryClient.invalidateQueries({ queryKey: ['freelance'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add portfolio item.');
    }
  }

  return (
    <FreelanceShell
      title="My Services & U Proof"
      subtitle="Control your U Available status, publish fixed-price packages, and add portfolio work samples."
      breadcrumbs={[{ label: 'U Freelancing', to: '/freelancing' }, { label: 'My Services' }]}
    >
      {notice && <Message tone="success" title={notice} />}
      {error && <Message tone="error" title={error} />}

      <section className={styles.card}>
        <h2>U Available & starting rates</h2>
        <form onSubmit={saveProfile} className={styles.form}>
          <div className={styles.fieldRow}>
            <label className={styles.field}>
              <span className={styles.label}>Availability</span>
              <select
                className={styles.select}
                value={availability}
                onChange={(e) => setAvailability(e.target.value as AvailabilityState)}
              >
                <option value="AVAILABLE">Available</option>
                <option value="BUSY">Busy</option>
                <option value="UNAVAILABLE">Unavailable</option>
              </select>
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Hourly rate (USD)</span>
              <input
                className={styles.input}
                type="number"
                min="1"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
              />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Starting project price (USD)</span>
              <input
                className={styles.input}
                type="number"
                min="1"
                value={startingPrice}
                onChange={(e) => setStartingPrice(e.target.value)}
              />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Experience</span>
              <select
                className={styles.select}
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
              >
                <option value="ENTRY">Entry</option>
                <option value="MID">Mid</option>
                <option value="SENIOR">Senior</option>
              </select>
            </label>
          </div>
          <div>
            <Button type="submit">Save availability</Button>
          </div>
        </form>
      </section>

      <section className={styles.card}>
        <h2>Publish a new service</h2>
        <form onSubmit={createService} className={styles.form}>
          <div className={styles.fieldRow}>
            <label className={styles.field}>
              <span className={styles.label}>Service title</span>
              <input
                className={styles.input}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Modern React dashboard UI"
                required
              />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Category</span>
              <select
                className={styles.select}
                value={categoryId || String(categories.data?.items[0]?.id ?? '')}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {(categories.data?.items ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className={styles.field}>
            <span className={styles.label}>Description</span>
            <textarea
              className={styles.textarea}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </label>
          <div className={styles.fieldRow}>
            <label className={styles.field}>
              <span className={styles.label}>Basic price (USD)</span>
              <input
                className={styles.input}
                type="number"
                min="1"
                value={basicPrice}
                onChange={(e) => setBasicPrice(e.target.value)}
                required
              />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Basic delivery days</span>
              <input
                className={styles.input}
                type="number"
                min="1"
                value={basicDays}
                onChange={(e) => setBasicDays(e.target.value)}
                required
              />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Standard price (USD)</span>
              <input
                className={styles.input}
                type="number"
                min="1"
                value={stdPrice}
                onChange={(e) => setStdPrice(e.target.value)}
                required
              />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Standard delivery days</span>
              <input
                className={styles.input}
                type="number"
                min="1"
                value={stdDays}
                onChange={(e) => setStdDays(e.target.value)}
                required
              />
            </label>
          </div>
          <div>
            <Button type="submit">Publish service</Button>
          </div>
        </form>
      </section>

      <section className={styles.stack}>
        <h2>Your published services ({myServices.data?.items.length ?? 0})</h2>
        <div className={styles.grid}>
          {(myServices.data?.items ?? []).map((s) => (
            <article key={s.id} className={styles.card}>
              <div className={styles.between}>
                <strong>{s.title}</strong>
                <span className={styles.pill}>{s.status}</span>
              </div>
              <p className={styles.muted}>
                From {formatMoney(s.startingPriceCents, s.currency)} · {s.packages.length} packages
              </p>
              <div className={styles.row}>
                <Button
                  variant="secondary"
                  onClick={async () => {
                    await freelanceApi.updateServiceStatus(
                      s.id,
                      s.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE',
                    );
                    void queryClient.invalidateQueries({ queryKey: ['freelance'] });
                  }}
                >
                  {s.status === 'ACTIVE' ? 'Pause' : 'Activate'}
                </Button>
                <Button
                  variant="secondary"
                  onClick={async () => {
                    await freelanceApi.deleteService(s.id);
                    void queryClient.invalidateQueries({ queryKey: ['freelance'] });
                  }}
                >
                  <Trash2 size={14} aria-hidden="true" /> Delete
                </Button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.card}>
        <h2>Add U Proof portfolio item</h2>
        <form onSubmit={addPortfolio} className={styles.form}>
          <label className={styles.field}>
            <span className={styles.label}>Work sample title</span>
            <input
              className={styles.input}
              value={pTitle}
              onChange={(e) => setPTitle(e.target.value)}
              required
            />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Description</span>
            <textarea
              className={styles.textarea}
              value={pDesc}
              onChange={(e) => setPDesc(e.target.value)}
              required
            />
          </label>
          <div className={styles.fieldRow}>
            <label className={styles.field}>
              <span className={styles.label}>Tools (comma-separated)</span>
              <input
                className={styles.input}
                value={pTools}
                onChange={(e) => setPTools(e.target.value)}
              />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Live https:// URL (optional)</span>
              <input
                className={styles.input}
                value={pUrl}
                onChange={(e) => setPUrl(e.target.value)}
                placeholder="https://example.com"
              />
            </label>
          </div>
          <div>
            <Button type="submit" variant="secondary">
              Add portfolio sample
            </Button>
          </div>
        </form>
      </section>
    </FreelanceShell>
  );
}
