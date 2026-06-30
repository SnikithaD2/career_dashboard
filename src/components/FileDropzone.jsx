import { useRef, useState } from 'react';

export default function FileDropzone({ accept, compact, title, hint, file, onFile, onRemove }) {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);

  return (
    <div>
      {!file ? (
        <div
          className={`dropzone ${compact ? 'compact' : ''} ${drag ? 'drag' : ''}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            if (e.dataTransfer.files.length) onFile(e.dataTransfer.files[0]);
          }}
        >
          <div className="icon">
            <svg width={compact ? 30 : 38} height={compact ? 30 : 38} viewBox="0 0 24 24" fill="none" stroke="#5B6472" strokeWidth="1.6">
              <path d="M12 16V4M12 4l-4 4M12 4l4 4" />
              <path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
            </svg>
          </div>
          <h3>{title}</h3>
          <p>{hint}</p>
          <span className="btn-pick">Choose file</span>
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            style={{ display: 'none' }}
            onChange={(e) => { if (e.target.files.length) onFile(e.target.files[0]); }}
          />
        </div>
      ) : null}

      {file && (
        <div className="file-chip">
          <div className="fi-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <path d="M14 2v6h6" />
            </svg>
          </div>
          <div>
            <div className="fi-name">{file.name}</div>
            <div className="fi-size">{(file.size / 1024).toFixed(0)} KB</div>
          </div>
          <button className="fi-remove" onClick={onRemove}>Remove</button>
        </div>
      )}
    </div>
  );
}
