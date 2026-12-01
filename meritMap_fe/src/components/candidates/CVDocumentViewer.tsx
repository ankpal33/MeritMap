import React, { useState, useEffect } from 'react';
import { FileText, Download, RefreshCw, Copy, Check, AlertCircle, FileSearch } from 'lucide-react';
import { Candidate } from '../../types';
import { documentStorageService, StoredCVDocument } from '../../services/documentStorageService';
import { Button } from '../common/Button';
import { CVProcessingStatusBadge } from './CandidateStatusBadge';

interface CVDocumentViewerProps {
  candidate: Candidate;
  onReplaceDocument: (file: File) => void;
  isReadOnly?: boolean;
}

export const CVDocumentViewer: React.FC<CVDocumentViewerProps> = ({
  candidate,
  onReplaceDocument,
  isReadOnly = false
}) => {
  const [doc, setDoc] = useState<StoredCVDocument | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    documentStorageService
      .getDocumentByCandidateId(candidate.id)
      .then((stored) => {
        if (isMounted) {
          setDoc(stored);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [candidate.id]);

  const rawText =
    doc?.extractedText ||
    candidate.extractedProfile?.rawTextPreview ||
    'No raw text extracted for this candidate profile.';

  const handleCopyText = () => {
    navigator.clipboard.writeText(rawText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadText = () => {
    const blob = new Blob([rawText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${candidate.fullName.replace(/\s+/g, '_')}_Extracted_CV.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onReplaceDocument(e.target.files[0]);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Document Meta Header Card */}
      <div className="card">
        <div className="card-body" style={{ padding: '1.25rem 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div className="file-type-badge" style={{ width: '42px', height: '42px', borderRadius: '10px' }}>
              <FileText size={22} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h4 style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>
                  {doc?.filename || `${candidate.fullName.replace(/\s+/g, '_')}_Resume.pdf`}
                </h4>
                <CVProcessingStatusBadge status={candidate.cvProcessingStatus} />
              </div>
              <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                Uploaded: {new Date(candidate.createdAt).toLocaleDateString()} • Format: {doc?.fileType?.toUpperCase() || 'PDF'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Button variant="secondary" size="sm" icon={<Copy size={13} />} onClick={handleCopyText}>
              {copied ? 'Copied' : 'Copy Text'}
            </Button>

            <Button variant="secondary" size="sm" icon={<Download size={13} />} onClick={handleDownloadText}>
              Export Raw Text
            </Button>

            {!isReadOnly && (
              <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer', margin: 0 }}>
                <RefreshCw size={13} />
                <span>Replace Document</span>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  style={{ display: 'none' }}
                  onChange={handleFileInputChange}
                />
              </label>
            )}
          </div>
        </div>
      </div>

      {/* Raw Extracted Document Text Preview */}
      <div className="card">
        <div className="card-header">
          <div className="card-title-group">
            <h3 className="card-title" style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FileSearch size={16} color="#6366f1" />
              <span>Extracted Document Plaintext</span>
            </h3>
            <p className="card-subtitle">
              Exact text stream retrieved by client-side parser for compliance audit and verification
            </p>
          </div>
        </div>

        <div className="card-body" style={{ padding: '1rem 1.5rem' }}>
          <pre
            style={{
              fontFamily: 'var(--font-family-mono)',
              fontSize: '12px',
              lineHeight: '1.6',
              color: '#334155',
              background: '#f8fafc',
              padding: '1.25rem',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              maxHeight: '480px',
              overflowY: 'auto',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word'
            }}
          >
            {rawText}
          </pre>
        </div>
      </div>
    </div>
  );
};
