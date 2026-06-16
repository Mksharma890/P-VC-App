import React, { useEffect, useRef } from 'react';

function VideoBox({ stream, muted = false, label, isLocal = false }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className={`video-box ${isLocal ? 'local' : 'remote'}`}>
      {stream ? (
        <video ref={videoRef} autoPlay playsInline muted={muted} />
      ) : (
        <div className="video-placeholder">
          <div className="placeholder-icon">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <circle cx="16" cy="12" r="5" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M6 26c0-5.523 4.477-10 10-10s10 4.477 10 10"
                    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </div>
          <span>{label ?? (isLocal ? 'Your camera' : 'Waiting for peer…')}</span>
        </div>
      )}
      <div className="video-label">{label}</div>
    </div>
  );
}

export default function VideoPanel({ localStream, remoteStream, localName, remoteName }) {
  return (
    <div className="video-panel">
      {/* Remote — main large view */}
      <VideoBox
        stream={remoteStream}
        label={remoteName ?? 'Remote'}
        muted={false}
      />

      {/* Local — picture-in-picture */}
      <div className="pip-wrap">
        <VideoBox
          stream={localStream}
          label="You"
          isLocal
          muted
        />
      </div>

      <style>{`
        .video-panel {
          position: relative;
          flex: 1;
          background: #050709;
          border-radius: var(--radius-lg);
          overflow: hidden;
          border: 1px solid var(--border);
        }
        .video-box {
          width: 100%; height: 100%;
          position: relative;
        }
        .video-box video {
          width: 100%; height: 100%;
          object-fit: cover;
          display: block;
        }
        .video-placeholder {
          width: 100%; height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          color: var(--text-muted);
          font-size: 13px;
          font-family: var(--font-mono);
        }
        .placeholder-icon {
          width: 56px; height: 56px;
          border-radius: 50%;
          background: var(--bg-surface);
          border: 1px solid var(--border);
          display: flex; align-items: center; justify-content: center;
          color: var(--text-muted);
        }
        .video-label {
          position: absolute;
          bottom: 10px; left: 12px;
          font-size: 11px;
          font-family: var(--font-mono);
          color: rgba(255,255,255,0.55);
          background: rgba(0,0,0,0.5);
          padding: 2px 8px;
          border-radius: 4px;
          pointer-events: none;
        }
        /* Picture-in-picture */
        .pip-wrap {
          position: absolute;
          bottom: 16px; right: 16px;
          width: 160px; height: 110px;
          border-radius: var(--radius);
          overflow: hidden;
          border: 2px solid var(--border);
          box-shadow: 0 4px 20px rgba(0,0,0,0.7);
        }
        .pip-wrap .video-box {
          border-radius: 0;
        }
        .pip-wrap .video-placeholder {
          font-size: 10px;
          gap: 6px;
        }
        .pip-wrap .placeholder-icon {
          width: 32px; height: 32px;
        }
        .pip-wrap .placeholder-icon svg { width: 18px; height: 18px; }
      `}</style>
    </div>
  );
}