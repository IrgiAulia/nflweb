'use client';

import { useState } from 'react';
import { Reveal } from '@/components/motion/Reveal';
import { SplitText } from '@/components/SplitText';
import { phases } from '@/content/site';

type Event = (typeof phases)[number]['events'][number] & {
  regional?: { date: string; region: string }[];
  note?: string;
  chips?: string[];
};

export function Agenda() {
  const [openEvents, setOpenEvents] = useState(() => new Set(['Get to Know']));
  const toggleEvent = (title: string) => {
    setOpenEvents((current) => {
      const next = new Set(current);
      if (next.has(title)) {
        next.delete(title);
      } else {
        next.add(title);
      }
      return next;
    });
  };

  return (
    <section className="section events-section" id="agenda">
      <div className="section-container">
        <Reveal className="section-heading">
          <SplitText className="h2" parts={[{ text: 'Rangkaian ' }, { text: 'acara NFL', em: true }]} />
        </Reveal>

        <div className="timeline">
          {phases.map((phase) => (
            <Reveal as="article" className="timeline-phase" key={phase.number}>
              <div className="phase-marker">
                <span>{phase.number}</span>
              </div>
              <div className="phase-heading">
                <span className="phase-label">{phase.label}</span>
                <h3>{phase.title}</h3>
                <p>{phase.text}</p>
              </div>
              <div className="phase-events">
                {(phase.events as Event[]).map((ev) => {
                  const expandable = Boolean(ev.regional || ev.chips);
                  const isOpen = openEvents.has(ev.title);

                  if (!expandable) {
                    return (
                      <div className="event-detail static-event" key={ev.title}>
                        <span className="event-date">{ev.date}</span>
                        <strong>{ev.title}</strong>
                        <p className="event-description">{ev.description}</p>
                      </div>
                    );
                  }

                  return (
                    <div className={`event-detail${isOpen ? ' is-open' : ''}`} key={ev.title}>
                      <div className="event-detail-summary">
                        <span className="event-date">{ev.date}</span>
                        <strong>{ev.title}</strong>
                        <button
                          className="summary-toggle"
                          type="button"
                          aria-label={isOpen ? `Tutup ${ev.title}` : `Buka ${ev.title}`}
                          aria-expanded={isOpen}
                          onClick={() => toggleEvent(ev.title)}
                        >
                          <span className="summary-plus" aria-hidden="true">{isOpen ? '×' : '+'}</span>
                        </button>
                      </div>
                      <p className="event-description">{ev.description}</p>
                      {isOpen && ev.regional && (
                        <div className="regional-schedule">
                          {ev.regional.map((r) => (
                            <div key={r.date}>
                              <span>{r.date}</span>
                              <strong>{r.region}</strong>
                            </div>
                          ))}
                        </div>
                      )}
                      {isOpen && ev.chips && (
                        <div className="activity-chips">
                          {ev.chips.map((c) => (
                            <span key={c}>{c}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
                {phase.upcoming && (
                  <div className="event-detail static-event">
                    <span className="event-date">{phase.upcoming.date}</span>
                    <strong>{phase.upcoming.title}</strong>
                    <p className="event-description">{phase.upcoming.description}</p>
                  </div>
                )}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
