import { SplitText } from '@/components/SplitText';
import { phases } from '@/content/site';

type Event = (typeof phases)[number]['events'][number] & {
  regional?: { date: string; region: string }[];
  note?: string;
  chips?: string[];
  open?: boolean;
};

export function Agenda() {
  return (
    <section className="section events-section" id="agenda">
      <div className="section-container">
        <div className="section-heading centered reveal">
          <SplitText parts={[{ text: 'RANGKAIAN ' }, { text: 'ACARA NFL', em: true }]} />
          <div className="heading-rule centered-rule">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>

        <div className="timeline">
          {phases.map((phase) => (
            <article className="timeline-phase reveal" key={phase.number}>
              <div className="phase-marker">
                <span>{phase.number}</span>
              </div>
              <div className="phase-heading">
                <span className="phase-label">{phase.label}</span>
                <h3>{phase.title}</h3>
                <p>{phase.text}</p>
              </div>
              <div className="phase-events">
                {(phase.events as Event[]).map((ev) => (
                  <details className="event-detail" open={ev.open} key={ev.title}>
                    <summary>
                      <span className="event-date">{ev.date}</span>
                      <strong>{ev.title}</strong>
                      <span className="summary-plus" aria-hidden="true">
                        +
                      </span>
                    </summary>
                    <p className="event-description">{ev.description}</p>
                    {ev.regional && (
                      <div className="regional-schedule">
                        {ev.regional.map((r) => (
                          <div key={r.date}>
                            <span>{r.date}</span>
                            <strong>{r.region}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                    {ev.note && (
                      <div className="coming-note">
                        <span>✦</span> {ev.note}
                      </div>
                    )}
                    {ev.chips && (
                      <div className="activity-chips">
                        {ev.chips.map((c) => (
                          <span key={c}>{c}</span>
                        ))}
                      </div>
                    )}
                  </details>
                ))}
                {phase.upcoming && (
                  <div className="event-detail static-event">
                    <span className="event-date">{phase.upcoming.date}</span>
                    <strong>{phase.upcoming.title}</strong>
                    <p className="event-description">{phase.upcoming.description}</p>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
