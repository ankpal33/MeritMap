import React, { useState, useRef, DragEvent } from 'react';
import { UploadCloud, FileText, CheckCircle2, AlertCircle, X, Loader2, Sparkles } from 'lucide-react';
import { Button } from '../common/Button';

export interface UploadedFileItem {
  id: string;
  file: File;
  name: string;
  size: number;
  extension: string;
  status: 'queued' | 'processing' | 'completed' | 'error';
  errorMessage?: string;
  extractedText?: string;
}

interface CandidateUploadZoneProps {
  files: UploadedFileItem[];
  onFilesChange: (files: UploadedFileItem[]) => void;
  disabled?: boolean;
  multiple?: boolean;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_EXTENSIONS = ['pdf', 'docx', 'txt'];

export const CandidateUploadZone: React.FC<CandidateUploadZoneProps> = ({
  files,
  onFilesChange,
  disabled = false,
  multiple = true
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processIncomingFiles = (incomingFiles: FileList | File[]) => {
    setErrorMessage(null);
    const newItems: UploadedFileItem[] = [];
    const existingNames = new Set(files.map((f) => f.name.toLowerCase()));

    for (let i = 0; i < incomingFiles.length; i++) {
      const file = incomingFiles[i];
      const extension = file.name.split('.').pop()?.toLowerCase() || '';

      // Validation 1: Extension
      if (!ALLOWED_EXTENSIONS.includes(extension)) {
        setErrorMessage(`"${file.name}" has an unsupported format. Please upload PDF or DOCX.`);
        continue;
      }

      // Validation 2: File Size
      if (file.size > MAX_FILE_SIZE) {
        setErrorMessage(`"${file.name}" exceeds the maximum allowed size of 10 MB.`);
        continue;
      }

      if (file.size === 0) {
        setErrorMessage(`"${file.name}" is empty (0 bytes).`);
        continue;
      }

      // Validation 3: Duplicate within batch
      if (existingNames.has(file.name.toLowerCase())) {
        setErrorMessage(`"${file.name}" is already added to this upload batch.`);
        continue;
      }

      existingNames.add(file.name.toLowerCase());
      newItems.push({
        id: `file_${Date.now()}_${Math.random().toString(36).substr(2, 4)}_${i}`,
        file,
        name: file.name,
        size: file.size,
        extension,
        status: 'queued'
      });

      if (!multiple) break;
    }

    if (newItems.length > 0) {
      onFilesChange(multiple ? [...files, ...newItems] : newItems);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!disabled) setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (!disabled && e.dataTransfer.files) {
      processIncomingFiles(e.dataTransfer.files);
    }
  };

  const handleRemoveFile = (idToRemove: string) => {
    onFilesChange(files.filter((f) => f.id !== idToRemove));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="candidate-upload-zone-wrapper">
      {/* Drag & Drop Card */}
      <div
        className={`cv-drop-zone ${isDragOver ? 'is-drag-over' : ''} ${disabled ? 'is-disabled' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !disabled && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.txt"
          multiple={multiple}
          style={{ display: 'none' }}
          onChange={(e) => {
            if (e.target.files) {
              processIncomingFiles(e.target.files);
              e.target.value = '';
            }
          }}
          disabled={disabled}
        />

        <div className="drop-zone-icon-box">
          <UploadCloud size={28} />
        </div>

        <div className="drop-zone-content">
          <div className="drop-zone-title">
            <span>Drag and drop candidate CVs here, or </span>
            <span className="browse-link">browse files</span>
          </div>
          <p className="drop-zone-subtitle">
            Supported formats: <strong>PDF, DOCX</strong> • Up to <strong>10 MB</strong> per document
          </p>
        </div>
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div className="cv-upload-error-banner">
          <AlertCircle size={16} />
          <span>{errorMessage}</span>
          <button type="button" className="close-err-btn" onClick={() => setErrorMessage(null)}>
            <X size={14} />
          </button>
        </div>
      )}

      {/* Selected Files List */}
      {files.length > 0 && (
        <div className="uploaded-files-list">
          <div className="uploaded-files-header">
            <span className="uploaded-count-title">
              {files.length} {files.length === 1 ? 'Document' : 'Documents'} Selected for Extraction
            </span>
            <button
              type="button"
              className="btn btn-subtle btn-sm"
              onClick={() => onFilesChange([])}
              style={{ color: '#ef4444', fontSize: '12px' }}
            >
              Clear All
            </button>
          </div>

          <div className="files-items-grid">
            {files.map((item) => (
              <div key={item.id} className={`file-upload-card ${item.status}`}>
                <div className="file-upload-card-left">
                  <div className="file-type-badge">
                    <FileText size={18} />
                  </div>
                  <div className="file-meta">
                    <span className="file-name text-truncate" title={item.name}>
                      {item.name}
                    </span>
                    <span className="file-size">{formatFileSize(item.size)}</span>
                  </div>
                </div>

                <div className="file-upload-card-right">
                  {item.status === 'processing' && (
                    <span className="file-status-indicator processing">
                      <Loader2 size={13} className="spin" />
                      <span>Parsing...</span>
                    </span>
                  )}
                  {item.status === 'completed' && (
                    <span className="file-status-indicator completed">
                      <CheckCircle2 size={13} />
                      <span>Extracted</span>
                    </span>
                  )}
                  {item.status === 'error' && (
                    <span className="file-status-indicator error" title={item.errorMessage}>
                      <AlertCircle size={13} />
                      <span>Failed</span>
                    </span>
                  )}

                  {!disabled && (
                    <button
                      type="button"
                      className="file-remove-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveFile(item.id);
                      }}
                      title="Remove file"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
