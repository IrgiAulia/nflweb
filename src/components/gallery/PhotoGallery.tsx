'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { photoGalleryDay2Photos, photoGalleryDay3Photos, photoGalleryDay4Photos, photoGalleryDay5Photos, photoGalleryPhotos } from '@/content/photo-gallery';
import { OrnamentLayer, type FloatSpec } from '@/components/Ornament';

type GalleryAlbum = 'day-1' | 'day-2' | 'day-3' | 'day-4' | 'day-5';
const getDownloadFilename = (src: string) => src.slice(src.lastIndexOf('/') + 1);
const ALBUM_CHANGE_EVENT = 'photo-gallery-album-change';
const ORNAMENTS = [
  { name: 'kawung', tone: 'gold', size: 62, x: '92%', y: '1%', rotate: -8, opacity: 0.72, hideSm: true },
  { name: 'bintang', tone: 'magenta', size: 30, x: '52%', y: '3%', rotate: 12, opacity: 0.56, hideSm: true },
  { name: 'kitiran', tone: 'forest', size: 38, x: '2%', y: '54%', rotate: -10, opacity: 0.35, hideSm: true },
] satisfies readonly FloatSpec[];

const getAlbumFromLocation = (): GalleryAlbum => {
  const album = new URLSearchParams(window.location.search).get('album');
  return album === 'day-2' || album === 'day-3' || album === 'day-4' || album === 'day-5' ? album : 'day-1';
};

export function PhotoGallery() {
  const [selectedAlbum, setSelectedAlbum] = useState<GalleryAlbum>('day-1');
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const photoTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const lightboxOpen = selectedPhotoIndex !== null;
  const currentPhotos = selectedAlbum === 'day-1'
    ? photoGalleryPhotos
    : selectedAlbum === 'day-2'
      ? photoGalleryDay2Photos
      : selectedAlbum === 'day-3'
        ? photoGalleryDay3Photos
        : selectedAlbum === 'day-4'
          ? photoGalleryDay4Photos
          : photoGalleryDay5Photos;
  const selectedPhoto = selectedPhotoIndex === null ? null : currentPhotos[selectedPhotoIndex];

  useEffect(() => {
    const syncAlbumFromLocation = () => setSelectedAlbum(getAlbumFromLocation());
    syncAlbumFromLocation();
    window.addEventListener('popstate', syncAlbumFromLocation);
    window.addEventListener(ALBUM_CHANGE_EVENT, syncAlbumFromLocation);
    return () => {
      window.removeEventListener('popstate', syncAlbumFromLocation);
      window.removeEventListener(ALBUM_CHANGE_EVENT, syncAlbumFromLocation);
    };
  }, []);

  const selectAlbum = (album: GalleryAlbum) => {
    setSelectedPhotoIndex(null);
    setSelectedAlbum(album);

    const url = new URL(window.location.href);
    if (album !== 'day-1') {
      url.searchParams.set('album', album);
    } else {
      url.searchParams.delete('album');
    }
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    window.dispatchEvent(new Event(ALBUM_CHANGE_EVENT));
  };

  useEffect(() => {
    if (!lightboxOpen) return;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedPhotoIndex(null);
      if (event.key === 'ArrowLeft') {
        setSelectedPhotoIndex((index) => (index === null ? null : Math.max(index - 1, 0)));
      }
      if (event.key === 'ArrowRight') {
        setSelectedPhotoIndex((index) => (index === null ? null : Math.min(index + 1, currentPhotos.length - 1)));
      }
    };

    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      photoTriggerRef.current?.focus();
    };
  }, [lightboxOpen, currentPhotos.length]);

  return (
    <section className="section photo-gallery-page" aria-labelledby="photoGalleryTitle">
      <OrnamentLayer specs={ORNAMENTS} />
      <div className="section-container">
        <header className="photo-gallery-header">
          <h1 id="photoGalleryTitle">Momen NFL 2026</h1>
          <p>Kumpulan momen kebersamaan dan semangat peserta NFL 2026.</p>
        </header>

        <div className="photo-gallery-panel">
          <div className="photo-gallery-tabs" role="group" aria-label="Album galeri">
            <button className="photo-gallery-tab" type="button" aria-current={selectedAlbum === 'day-1'} onClick={() => selectAlbum('day-1')}>Hari ke-1</button>
            <button className="photo-gallery-tab" type="button" aria-current={selectedAlbum === 'day-2'} onClick={() => selectAlbum('day-2')}>Hari ke-2</button>
            <button className="photo-gallery-tab" type="button" aria-current={selectedAlbum === 'day-3'} onClick={() => selectAlbum('day-3')}>Hari ke-3</button>
            <button className="photo-gallery-tab" type="button" aria-current={selectedAlbum === 'day-4'} onClick={() => selectAlbum('day-4')}>Hari ke-4</button>
            <button className="photo-gallery-tab" type="button" aria-current={selectedAlbum === 'day-5'} onClick={() => selectAlbum('day-5')}>Hari ke-5</button>
          </div>

          <div className="photo-gallery-grid">
            {currentPhotos.map((photo, index) => (
              <figure className="photo-gallery-card" key={photo.src}>
                <Image src={photo.displaySrc} alt={photo.alt} fill sizes="(max-width: 720px) 50vw, 33vw" priority={index < 3} />
                <div className="photo-gallery-actions">
                  <a className="photo-gallery-action" href={photo.src} download={getDownloadFilename(photo.src)} aria-label={`Unduh foto ${photo.alt}`}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v4h14v-4" />
                    </svg>
                  </a>
                  <button
                    className="photo-gallery-action"
                    type="button"
                    aria-label={`Perbesar foto ${photo.alt}`}
                    onClick={(event) => {
                      photoTriggerRef.current = event.currentTarget;
                      setSelectedPhotoIndex(index);
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M8 3H3v5m0-5 6 6m7-6h5v5m0-5-6 6M3 16v5h5m-5 0 6-6m5 6h5v-5m0 5-6-6" />
                    </svg>
                  </button>
                </div>
              </figure>
            ))}
          </div>
        </div>
      </div>

      {selectedPhoto && selectedPhotoIndex !== null && (
        <div
          className="photo-gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Foto ${selectedPhotoIndex + 1} dari ${currentPhotos.length}: ${selectedPhoto.alt}`}
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedPhotoIndex(null);
          }}
        >
          <div className="photo-gallery-lightbox-content">
            <div className="photo-gallery-lightbox-image">
              <Image
                src={selectedPhoto.displaySrc}
                alt={selectedPhoto.alt}
                width={0}
                height={0}
                sizes="(max-width: 720px) calc(100vw - 48px), min(1100px, calc(100vw - 48px))"
                style={{ width: 'auto', height: 'auto' }}
              />
              <div className="photo-gallery-lightbox-actions">
                <a className="photo-gallery-action photo-gallery-lightbox-action" href={selectedPhoto.src} download={getDownloadFilename(selectedPhoto.src)} aria-label={`Unduh foto ${selectedPhoto.alt}`}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v4h14v-4" />
                  </svg>
                </a>
                <button
                  ref={closeButtonRef}
                  className="photo-gallery-action photo-gallery-lightbox-action"
                  type="button"
                  aria-label="Perkecil foto"
                  onClick={() => setSelectedPhotoIndex(null)}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M8 3v5H3m13-5v5h5M3 16h5v5m13-5h-5v5" />
                  </svg>
                </button>
              </div>
              {selectedPhotoIndex > 0 && (
                <button
                  className="photo-gallery-nav photo-gallery-nav-previous"
                  type="button"
                  aria-label="Foto sebelumnya"
                  onClick={() => setSelectedPhotoIndex((index) => (index === null ? null : index - 1))}
                >
                  ←
                </button>
              )}
              {selectedPhotoIndex < currentPhotos.length - 1 && (
                <button
                  className="photo-gallery-nav photo-gallery-nav-next"
                  type="button"
                  aria-label="Foto berikutnya"
                  onClick={() => setSelectedPhotoIndex((index) => (index === null ? null : index + 1))}
                >
                  →
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
