import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Message } from '../../../design-system/Message';
import { SimulatedLabel } from '../../../design-system/Tag';
import { getOpportunities } from '../../../shared/api/connect';
import { ConnectShell } from '../components/ConnectShell';
import ui from '../connect.module.css';

export function OpportunitiesPage() {
  const opps = useQuery({ queryKey: ['connect', 'opportunities'], queryFn: getOpportunities });

  return (
    <ConnectShell
      title="Opportunities"
      subtitle="Rule-based relevance using your profile skills and interests — not AI matching."
    >
      <Message tone="info" title="Module boundaries stay clear">
        <p>
          Full freelance contracts, learning courses, and job applications live in their own
          modules. Previews below link straight to each workspace.
        </p>
      </Message>

      {opps.data && (
        <div className={ui.grid}>
          {opps.data.items.map((item) => (
            <article key={item.id} className={ui.card}>
              <div className={ui.cardHead}>
                <span className={`${ui.pill} ${item.simulated ? '' : ui.pillTeal}`}>
                  {item.meta}
                </span>
                {item.simulated && <SimulatedLabel>Preview</SimulatedLabel>}
              </div>
              <Link to={item.to} className={ui.cardTitle}>
                {item.title}
              </Link>
              <p className={ui.muted}>{item.summary}</p>
              <div className={ui.row}>
                {item.matchReasons.map((reason) => (
                  <span key={reason} className={ui.pill}>
                    {reason}
                  </span>
                ))}
              </div>
              <Link to={item.to} className={ui.linkBtn}>
                Open <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      )}
    </ConnectShell>
  );
}
