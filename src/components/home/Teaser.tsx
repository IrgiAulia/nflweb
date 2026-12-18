import Image from 'next/image';
import { TeaserPlayer } from './TeaserPlayer';

export function Teaser() {
  return (
    <section className="section teaser-section" aria-labelledby="teaserTitle">
      <div className="section-container">
        <div className="section-heading">
          <h2 id="teaserTitle" className="h2">
            Teaser NFL 2026
          </h2>
        </div>

        <div className="teaser-stage">
          <div className="teaser-frame">
            <TeaserPlayer />
            <span className="teaser-video-trim" aria-hidden="true" />
            <Image
              className="teaser-frame-art"
              src="/teaser/golden-winged-frame-new.png"
              alt=""
              fill
              sizes="(max-width: 1432px) calc(100vw - 32px), 1400px"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
