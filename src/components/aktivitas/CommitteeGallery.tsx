'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { committeeGroups } from '@/content/committee';

const committeeTabLabels: Record<string, string> = {
  ph: 'PH',
  humlo: 'Humlo',
  loko: 'Loko',
  medkre: 'Medkre',
  perkap: 'Perkap',
  sponsorship: 'Sponsor',
};

const committeeTabs = [
  { slug: 'all', name: 'Seluruh Panitia' },
  ...committeeGroups.map(({ slug, name }) => ({ slug, name: committeeTabLabels[slug] ?? name })),
];

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export function CommitteeGallery() {
  const [activeTabSlug, setActiveTabSlug] = useState('all');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeTab = committeeTabs.find((tab) => tab.slug === activeTabSlug) ?? committeeTabs[0];
  const visibleGroups =
    activeTab.slug === 'all'
      ? committeeGroups
      : committeeGroups.filter((group) => group.slug === activeTab.slug);

  function handleTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const activeIndex = committeeTabs.findIndex((tab) => tab.slug === activeTab.slug);
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight') nextIndex = (activeIndex + 1) % committeeTabs.length;
    if (event.key === 'ArrowLeft') nextIndex = (activeIndex - 1 + committeeTabs.length) % committeeTabs.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = committeeTabs.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    setActiveTabSlug(committeeTabs[nextIndex].slug);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <>
      <div className="committee-tabs" role="tablist" aria-label="Pilih susunan panitia" onKeyDown={handleTabKeyDown}>
        {committeeTabs.map((tab, index) => {
          const isActive = activeTab.slug === tab.slug;

          return (
            <button
              key={tab.slug}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              className="committee-tab"
              type="button"
              role="tab"
              id={`committee-tab-${tab.slug}`}
              aria-selected={isActive}
              aria-controls="committee-panel"
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveTabSlug(tab.slug)}
            >
              {tab.name}
            </button>
          );
        })}
      </div>

      <div
        className={`committee-tabpanel${activeTab.slug === 'all' ? '' : ' committee-tabpanel-division'}`}
        id="committee-panel"
        role="tabpanel"
        aria-labelledby={`committee-tab-${activeTab.slug}`}
        tabIndex={0}
      >
        <div className="committee-groups">
          {visibleGroups.map((group) => (
            <section className="committee-group" key={group.slug} aria-labelledby={`committee-${group.slug}`}>
              <header className="committee-group-heading">
                <h2 id={`committee-${group.slug}`}>{group.name}</h2>
              </header>
              <div className="committee-grid" aria-label={`Anggota ${group.name}`}>
                {group.members.map((member) => (
                  <figure className="gugus-guide committee-member" key={member.name}>
                    <div className={`gugus-guide-frame${member.photo ? '' : ' committee-photo-missing'}`}>
                      <Image
                        className="gugus-guide-background"
                        src="/gugus/Background.svg"
                        alt=""
                        fill
                        sizes="(max-width: 640px) 42vw, (max-width: 960px) 22vw, 190px"
                        unoptimized
                      />
                      {member.photo ? (
                        <Image
                          className="gugus-guide-photo"
                          src={`${member.photo}?v=4`}
                          alt={`Foto ${member.name}`}
                          fill
                          sizes="(max-width: 640px) 42vw, (max-width: 960px) 22vw, 190px"
                          unoptimized
                        />
                      ) : (
                        <span className="committee-photo-initials" aria-hidden="true">
                          {getInitials(member.name)}
                        </span>
                      )}
                    </div>
                    <figcaption>
                      {member.name}
                      {member.role && <span className="committee-member-role">{member.role}</span>}
                      {!member.photo && <span className="committee-photo-note">Foto belum tersedia</span>}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
