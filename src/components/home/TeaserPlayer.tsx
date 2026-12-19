'use client';

import { useEffect, useRef, useState } from 'react';

const playbackRates = [0.75, 1, 1.25, 1.5, 2];

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';

  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
  }

  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`;
}

export function TeaserPlayer() {
  const playerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const volumeRef = useRef<HTMLDivElement>(null);
  const volumeButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isVolumeOpen, setIsVolumeOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [errorMessage, setErrorMessage] = useState('');
  const progress = duration > 0 ? Math.min((currentTime / duration) * 100, 100) : 0;

  useEffect(() => {
    const updateFullscreen = () => {
      setIsFullscreen(document.fullscreenElement === playerRef.current);
    };

    document.addEventListener('fullscreenchange', updateFullscreen);
    return () => document.removeEventListener('fullscreenchange', updateFullscreen);
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isMenuOpen]);

  useEffect(() => {
    if (!isVolumeOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !volumeRef.current?.contains(event.target)) {
        setIsVolumeOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsVolumeOpen(false);
        volumeButtonRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isVolumeOpen]);

  const togglePlayback = async () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      try {
        await video.play();
        setErrorMessage('');
      } catch {
        setErrorMessage('Video tidak dapat diputar. Coba lagi.');
      }
      return;
    }

    video.pause();
  };

  const changeVolume = (nextVolume: number) => {
    const video = videoRef.current;
    if (!video) return;

    video.volume = nextVolume;
    video.muted = nextVolume === 0;
    setVolume(video.volume);
    setIsMuted(video.muted);
  };

  const toggleFullscreen = async () => {
    const player = playerRef.current;
    if (!player) return;

    try {
      if (document.fullscreenElement === player) {
        await document.exitFullscreen();
      } else if (player.requestFullscreen) {
        await player.requestFullscreen();
      } else {
        setErrorMessage('Layar penuh tidak didukung browser ini.');
      }
    } catch {
      setErrorMessage('Tidak dapat membuka layar penuh.');
    }
  };

  const seek = (value: string) => {
    const video = videoRef.current;
    if (!video || duration <= 0) return;

    const nextTime = Number(value);
    video.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const selectPlaybackRate = (rate: number) => {
    const video = videoRef.current;
    if (video) video.playbackRate = rate;
    setPlaybackRate(rate);
    setIsMenuOpen(false);
    menuButtonRef.current?.focus();
  };

  return (
    <div ref={playerRef} className={`teaser-player${isPlaying ? ' is-playing' : ''}`}>
      <div className="teaser-video-clip">
        <video
          ref={videoRef}
          className="teaser-video"
          preload="metadata"
          playsInline
          poster="/teaser/nyong-kencot-poster.jpg"
          aria-label="Video teaser Nusantara Future Leaders"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
          onLoadedMetadata={(event) => {
            setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0);
            setCurrentTime(event.currentTarget.currentTime);
          }}
          onDurationChange={(event) => {
            setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0);
          }}
          onVolumeChange={(event) => {
            setVolume(event.currentTarget.volume);
            setIsMuted(event.currentTarget.muted);
          }}
          onError={() => setErrorMessage('Video gagal dimuat. Coba muat ulang halaman.')}
        >
          <source src="/teaser/nyong-kencot-colorful.mp4" type="video/mp4" />
          Browser Anda tidak mendukung pemutaran video.
        </video>
      </div>

      <button
        className="teaser-center-toggle"
        type="button"
        aria-label={isPlaying ? 'Jeda video' : 'Putar video'}
        aria-pressed={isPlaying}
        onClick={() => void togglePlayback()}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {isPlaying ? (
            <>
              <path d="M7 5h4v14H7z" />
              <path d="M15 5h4v14h-4z" />
            </>
          ) : (
            <path d="M8 5v14l11-7z" />
          )}
        </svg>
      </button>

      <div className="teaser-player-controls">
        <div className="teaser-control-row">
          <span className="teaser-control-time">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>

          <div className="teaser-control-actions" role="group" aria-label="Kontrol video">
            <div className="teaser-volume-wrap" ref={volumeRef}>
              <button
                ref={volumeButtonRef}
                className="teaser-control-button"
                type="button"
                aria-label={isVolumeOpen ? 'Tutup pengatur volume' : 'Atur volume'}
                aria-expanded={isVolumeOpen}
                aria-controls="teaser-volume-popup"
                title={isVolumeOpen ? 'Tutup pengatur volume' : 'Atur volume'}
                onClick={() => {
                  setIsMenuOpen(false);
                  setIsVolumeOpen((open) => !open);
                }}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 9v6h4l5 4V5L8 9H4z" />
                  {isMuted || volume === 0 ? (
                    <>
                      <path d="m16 9 5 6" />
                      <path d="m21 9-5 6" />
                    </>
                  ) : (
                    <>
                      <path d="M16 9a5 5 0 0 1 0 6" />
                      <path d="M18.5 6.5a9 9 0 0 1 0 11" />
                    </>
                  )}
                </svg>
              </button>
              {isVolumeOpen && (
                <div
                  id="teaser-volume-popup"
                  className="teaser-volume-popover"
                  role="group"
                  aria-label="Pengatur volume"
                >
                  <input
                    className="teaser-volume-slider"
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={isMuted ? 0 : volume}
                    aria-label="Volume video"
                    aria-orientation="vertical"
                    aria-valuetext={`${Math.round((isMuted ? 0 : volume) * 100)} persen`}
                    onChange={(event) => changeVolume(event.currentTarget.valueAsNumber)}
                  />
                </div>
              )}
            </div>

            <button
              className="teaser-control-button"
              type="button"
              aria-label={isFullscreen ? 'Keluar dari layar penuh' : 'Perbesar video'}
              title={isFullscreen ? 'Keluar dari layar penuh' : 'Perbesar video'}
              onClick={() => void toggleFullscreen()}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {isFullscreen ? (
                  <path d="M8 3v5H3M16 3v5h5M8 21v-5H3m13 5v-5h5" />
                ) : (
                  <path d="M3 9V3h6M15 3h6v6M3 15v6h6m6 0h6v-6" />
                )}
              </svg>
            </button>

            <div className="teaser-menu-wrap" ref={menuRef}>
              <button
                ref={menuButtonRef}
                className="teaser-control-button"
                type="button"
                aria-label="Opsi video"
                aria-haspopup="menu"
                aria-expanded={isMenuOpen}
                title="Opsi video"
                onClick={() => {
                  setIsVolumeOpen(false);
                  setIsMenuOpen((open) => !open);
                }}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="5" r="1.6" />
                  <circle cx="12" cy="12" r="1.6" />
                  <circle cx="12" cy="19" r="1.6" />
                </svg>
              </button>
              {isMenuOpen && (
                <div className="teaser-menu" role="menu" aria-label="Kecepatan pemutaran">
                  {playbackRates.map((rate) => (
                    <button
                      key={rate}
                      className="teaser-menu-item"
                      type="button"
                      role="menuitemradio"
                      aria-checked={playbackRate === rate}
                      onClick={() => selectPlaybackRate(rate)}
                    >
                      <span>{rate === 1 ? 'Normal' : `${rate}x`}</span>
                      {playbackRate === rate && <span aria-hidden="true">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <input
          className="teaser-progress"
          type="range"
          min={0}
          max={duration || 1}
          step={0.1}
          value={duration > 0 ? Math.min(currentTime, duration) : 0}
          aria-label="Posisi video"
          aria-valuetext={`${formatTime(currentTime)} dari ${formatTime(duration)}`}
          disabled={duration <= 0}
          style={{
            background: `linear-gradient(to right, #fff ${progress}%, rgba(255, 255, 255, 0.4) ${progress}%)`,
          }}
          onChange={(event) => seek(event.currentTarget.value)}
        />
      </div>

      {errorMessage && (
        <p className="teaser-player-error" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  );
}