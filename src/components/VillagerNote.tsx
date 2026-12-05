import { useEffect } from 'react';
import type { HouseId, HouseMetadata } from '../types';
import './VillagerNote.css';

export interface VillagerNoteProps {
  house: HouseMetadata | null;
  isLit: boolean;
  onToggleLight: (houseId: HouseId) => void;
  onClose: () => void;
}

export function VillagerNote({
  house,
  isLit,
  onToggleLight,
  onClose,
}: VillagerNoteProps) {
  useEffect(() => {
    if (!house) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [house, onClose]);

  if (!house) {
    return null;
  }

  return (
    <div className="villager-note-region">
      <aside
        key={house.id}
        className="villager-note"
        role="dialog"
        aria-modal="false"
        aria-labelledby="villager-note-title"
      >
        <div className="villager-note__trim" aria-hidden="true" />
        <div className="villager-note__content">
          <div className="villager-note__header">
            <div className="villager-note__identity">
              <div
                className={`villager-note__crest${isLit ? ' villager-note__crest--lit' : ''}`}
                aria-hidden="true"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M3 11.5L12 4L21 11.5"
                    stroke="#FFF8EE"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M6 10.5V19.5H18V10.5"
                    stroke="#FFF8EE"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <rect
                    x="9.5"
                    y="12.2"
                    width="5"
                    height="5"
                    rx="1"
                    fill={isLit ? '#FFD269' : '#6A82A8'}
                    stroke="#FFF8EE"
                    strokeWidth="1.2"
                  />
                </svg>
              </div>
              <div className="villager-note__titles">
                <h2 id="villager-note-title" className="villager-note__house-name">
                  {house.name}
                </h2>
                <p className="villager-note__villager">
                  <span>{house.villager}</span>
                  <span className="villager-note__dot" aria-hidden="true">
                    &bull;
                  </span>
                  <span className="villager-note__role">{house.role}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              className="villager-note__close"
              onClick={onClose}
              aria-label="Close villager note"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path
                  d="M2.5 2.5L11.5 11.5M11.5 2.5L2.5 11.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          <p className="villager-note__message">&ldquo;{house.note}&rdquo;</p>

          <div className="villager-note__footer">
            <span className="villager-note__treat" title={`Signature treat: ${house.treat}`}>
              <svg
                className="villager-note__treat-icon"
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="8" cy="8" r="6" fill="#D93246" stroke="#FFF8EE" strokeWidth="1.4" />
                <path
                  d="M8 2.5V13.5M2.5 8H13.5"
                  stroke="#FFF8EE"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
              <span>{house.treat}</span>
            </span>

            <button
              type="button"
              className={`villager-note__toggle ${
                isLit ? 'villager-note__toggle--dim' : 'villager-note__toggle--light-up'
              }`}
              onClick={() => onToggleLight(house.id)}
              aria-pressed={isLit}
            >
              {isLit ? (
                <>
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M12.5 10.2A5.5 5.5 0 0 1 5.8 3.5a5.5 5.5 0 1 0 6.7 6.7Z"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>Dim Windows</span>
                </>
              ) : (
                <>
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M8 1.8L9.6 6.4L14.2 8L9.6 9.6L8 14.2L6.4 9.6L1.8 8L6.4 6.4L8 1.8Z"
                      fill="currentColor"
                    />
                  </svg>
                  <span>Light Up Windows</span>
                </>
              )}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

export default VillagerNote;
