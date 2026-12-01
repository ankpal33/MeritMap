import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  UserPlus,
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Briefcase,
  Sparkles,
  Info
} from 'lucide-react';
import {
  Position,
  Candidate,
  ApplicationStatus,
  CVProcessingStatus
} from '../../types';
import { positionsService } from '../../services/positionsService';
import { candidatesService } from '../../services/candidatesService';
import { cvParserService } from '../../services/cvParserService';
import { documentStorageService } from '../../services/documentStorageService';
import { Button } from '../../components/common/Button';
import { FormField } from '../../components/common/FormField';
import {
  CandidateUploadZone,
  UploadedFileItem
} from '../../components/candidates/CandidateUploadZone';

export const AddCandidatePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'upload' ? 'upload' : 'manual';
  const preselectedPosId = searchParams.get('positionId') || '';

  const [activeTab, setActiveTab] = useState<'manual' | 'upload'>(initialTab);
  const [positions, setPositions] = useState<Position[]>([]);
  const [selectedPositionId, setSelectedPositionId] = useState(preselectedPosId);

  // Manual Form State
  const [manualForm, setManualForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    designation: 'Software Engineer',
    currentCompany: '',
    totalExperience: 5,
    location: 'San Francisco, CA',
    linkedInUrl: '',
    portfolioUrl: '',
    additionalNotes: ''
  });
  const [manualErrors, setManualErrors] = useState<Record<string, string>>({});

  // CV Upload State
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFileItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [processingLog, setProcessingLog] = useState<string[]>([]);

  useEffect(() => {
    const list = positionsService.getPositions();
    setPositions(list);
    if (!selectedPositionId && list.length > 0) {
      setSelectedPositionId(list[0].id);
    }
  }, [selectedPositionId]);

  // Handle Manual Submission
  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!manualForm.fullName.trim()) newErrors.fullName = 'Full name is required';
    if (!manualForm.email.trim()) newErrors.email = 'Email address is required';
    if (!selectedPositionId) newErrors.positionId = 'Target position is required';

    if (Object.keys(newErrors).length > 0) {
      setManualErrors(newErrors);
      return;
    }

    const targetPos = positionsService.getPositionById(selectedPositionId);

    const created = candidatesService.createCandidate({
      fullName: manualForm.fullName.trim(),
      email: manualForm.email.trim(),
      phone: manualForm.phone.trim(),
      designation: manualForm.designation.trim() || 'Software Engineer',
      currentCompany: manualForm.currentCompany.trim() || 'N/A',
      totalExperience: Number(manualForm.totalExperience) || 0,
      location: manualForm.location.trim() || 'Remote',
      linkedInUrl: manualForm.linkedInUrl.trim(),
      portfolioUrl: manualForm.portfolioUrl.trim(),
      additionalNotes: manualForm.additionalNotes.trim(),
      positionId: selectedPositionId,
      positionTitle: targetPos?.title || 'Open Position',
      positionDepartment: targetPos?.department || 'Engineering',
      applicationStatus: 'New',
      cvProcessingStatus: 'Manual',
      verificationStatus: 'Unverified',
      extractedProfile: {
        summary: manualForm.additionalNotes || `Candidate profile for ${manualForm.fullName}`,
        experiences: [
          {
            id: `exp_${Date.now()}`,
            company: manualForm.currentCompany || 'Previous Company',
            designation: manualForm.designation || 'Engineer',
            startDate: '2021',
            endDate: 'Present',
            isCurrent: true,
            responsibilities: ['Core responsibilities entered manually by recruiter.'],
            extractionState: 'Manual'
          }
        ],
        education: [
          {
            id: `edu_${Date.now()}`,
            institution: 'University / Institute',
            qualification: 'Degree',
            specialization: 'Computer Science',
            graduationYear: '2020',
            extractionState: 'Manual'
          }
        ],
        skills: (targetPos?.requiredSkills || []).map((s) => ({
          id: `sk_man_${Math.random()}`,
          name: s,
          category: 'Technical',
          source: 'Recruiter Added',
          verificationStatus: 'Verified'
        })),
        certifications: []
      }
    });

    navigate(`/candidates/${created.id}`);
  };

  // Handle Batch CV Upload & Parsing
  const handleProcessUploads = async () => {
    if (uploadedFiles.length === 0) return;
    if (!selectedPositionId) {
      alert('Please select a target position for the uploaded CVs.');
      return;
    }

    setIsProcessing(true);
    setProcessingProgress(0);
    setProcessingLog([]);

    const targetPos = positionsService.getPositionById(selectedPositionId);
    let createdCandidateIds: string[] = [];

    for (let i = 0; i < uploadedFiles.length; i++) {
      const fileItem = uploadedFiles[i];
      setProcessingLog((prev) => [...prev, `Extracting text from "${fileItem.name}"...`]);

      // 1. Text extraction
      const { text, errors } = await cvParserService.extractTextFromFile(fileItem.file);

      // 2. Structured parsing
      const parseResult = cvParserService.parseStructuredProfile(
        text || `Candidate Resume: ${fileItem.name}`,
        fileItem.name
      );

      const candidateId = `cand_${Date.now().toString(36)}_${Math.random().toString(36).substr(2, 4)}`;
      const docId = `doc_${Date.now().toString(36)}_${Math.random().toString(36).substr(2, 4)}`;

      // 3. Save raw file & extracted text to IndexedDB
      await documentStorageService.saveDocument({
        id: docId,
        candidateId,
        filename: fileItem.name,
        fileType: fileItem.extension,
        fileSize: fileItem.size,
        fileBlob: fileItem.file,
        extractedText: text || parseResult.extractedText,
        uploadedAt: new Date().toISOString()
      });

      // 4. Create candidate portfolio in persistence
      const created = candidatesService.createCandidate({
        id: candidateId,
        fullName: parseResult.parsedProfile.fullName,
        email: parseResult.parsedProfile.email,
        phone: parseResult.parsedProfile.phone,
        designation: parseResult.parsedProfile.designation,
        currentCompany: parseResult.parsedProfile.currentCompany,
        totalExperience: parseResult.parsedProfile.totalExperience,
        location: parseResult.parsedProfile.location,
        linkedInUrl: parseResult.parsedProfile.linkedInUrl,
        portfolioUrl: parseResult.parsedProfile.portfolioUrl,
        positionId: selectedPositionId,
        positionTitle: targetPos?.title || 'Open Position',
        positionDepartment: targetPos?.department || 'Engineering',
        applicationStatus: 'New',
        cvDocumentId: docId,
        cvProcessingStatus: errors.length > 0 && !text ? 'Failed' : 'Completed',
        verificationStatus: 'Unverified',
        extractedProfile: parseResult.parsedProfile.profile
      });

      createdCandidateIds.push(created.id);
      setProcessingProgress(Math.round(((i + 1) / uploadedFiles.length) * 100));
    }

    setProcessingLog((prev) => [...prev, 'All candidate dossiers successfully generated!']);
    setTimeout(() => {
      setIsProcessing(false);
      if (createdCandidateIds.length === 1) {
        navigate(`/candidates/${createdCandidateIds[0]}`);
      } else {
        navigate('/candidates');
      }
    }, 800);
  };

  return (
    <div className="page-container" style={{ maxWidth: '860px', margin: '0 auto' }}>
      {/* Top Banner */}
      <div className="page-header-banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
          <button
            type="button"
            className="criteria-btn-action"
            onClick={() => navigate('/candidates')}
            title="Back to Candidates"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="page-title">Add Candidate to Pipeline</h1>
            <p className="page-subtitle">
              Upload candidate CVs for client-side extraction, or create manual applicant profiles.
            </p>
          </div>
        </div>
      </div>

      {/* Target Position Selection Card */}
      <div className="card" style={{ padding: '1.25rem' }}>
        <FormField
          label="Associate with Job Position"
          required
          helperText="Evaluation criteria & skills will be mapped to this position"
        >
          <select
            className="form-select"
            value={selectedPositionId}
            onChange={(e) => setSelectedPositionId(e.target.value)}
          >
            {positions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.department} • {p.status})
              </option>
            ))}
          </select>
        </FormField>
      </div>

      {/* Method Tabs */}
      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <button
          type="button"
          onClick={() => setActiveTab('upload')}
          className={`btn ${activeTab === 'upload' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ flex: 1, padding: '0.75rem', justifyContent: 'center' }}
        >
          <UploadCloud size={16} />
          <span>Upload Candidate CV(s)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('manual')}
          className={`btn ${activeTab === 'manual' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ flex: 1, padding: '0.75rem', justifyContent: 'center' }}
        >
          <UserPlus size={16} />
          <span>Manual Candidate Entry</span>
        </button>
      </div>

      {/* =========================================================================
          TAB 1: CV UPLOAD ZONE
          ========================================================================= */}
      {activeTab === 'upload' && (
        <div className="card">
          <div className="card-header">
            <div className="card-title-group">
              <h3 className="card-title">Client-Side CV Extraction</h3>
              <p className="card-subtitle">
                Parses PDF and DOCX files securely in your browser without external server transmission.
              </p>
            </div>
          </div>

          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <CandidateUploadZone
              files={uploadedFiles}
              onFilesChange={setUploadedFiles}
              disabled={isProcessing}
            />

            {/* Progress Bar & Log */}
            {isProcessing && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', background: '#fafbfc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '13px', fontWeight: 600 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#6366f1' }}>
                    <Loader2 size={15} className="spin" />
                    <span>Processing {uploadedFiles.length} Document(s)...</span>
                  </span>
                  <span>{processingProgress}%</span>
                </div>

                <div className="pipeline-progress-bar">
                  <div
                    className="pipeline-progress-fill"
                    style={{ width: `${processingProgress}%`, backgroundColor: '#6366f1' }}
                  />
                </div>

                <div style={{ fontSize: '11.5px', color: '#64748b', maxHeight: '80px', overflowY: 'auto' }}>
                  {processingLog.map((log, i) => (
                    <div key={i}>• {log}</div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="card-footer" style={{ justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: '#64748b' }}>
              {uploadedFiles.length} files selected
            </span>
            <Button
              variant="primary"
              icon={isProcessing ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
              onClick={handleProcessUploads}
              disabled={uploadedFiles.length === 0 || isProcessing}
            >
              {isProcessing ? 'Extracting Profiles...' : 'Extract & Create Portfolios'}
            </Button>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: MANUAL FORM
          ========================================================================= */}
      {activeTab === 'manual' && (
        <form onSubmit={handleManualSubmit}>
          <div className="card">
            <div className="card-header">
              <div className="card-title-group">
                <h3 className="card-title">Manual Candidate Profile</h3>
                <p className="card-subtitle">
                  Enter candidate information and initial work background.
                </p>
              </div>
            </div>

            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="form-grid-2">
                <FormField label="Full Name" required error={manualErrors.fullName}>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Elena Vasquez"
                    value={manualForm.fullName}
                    onChange={(e) => setManualForm({ ...manualForm, fullName: e.target.value })}
                  />
                </FormField>

                <FormField label="Email Address" required error={manualErrors.email}>
                  <input
                    type="email"
                    className="form-input"
                    placeholder="e.g. elena.vasquez@example.com"
                    value={manualForm.email}
                    onChange={(e) => setManualForm({ ...manualForm, email: e.target.value })}
                  />
                </FormField>
              </div>

              <div className="form-grid-3">
                <FormField label="Current Designation">
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Senior Software Engineer"
                    value={manualForm.designation}
                    onChange={(e) => setManualForm({ ...manualForm, designation: e.target.value })}
                  />
                </FormField>

                <FormField label="Current Company">
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. DataCore Labs"
                    value={manualForm.currentCompany}
                    onChange={(e) => setManualForm({ ...manualForm, currentCompany: e.target.value })}
                  />
                </FormField>

                <FormField label="Total Experience (Years)">
                  <input
                    type="number"
                    min={0}
                    max={40}
                    className="form-input"
                    value={manualForm.totalExperience}
                    onChange={(e) => setManualForm({ ...manualForm, totalExperience: parseInt(e.target.value, 10) || 0 })}
                  />
                </FormField>
              </div>

              <div className="form-grid-2">
                <FormField label="Location">
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. San Francisco, CA"
                    value={manualForm.location}
                    onChange={(e) => setManualForm({ ...manualForm, location: e.target.value })}
                  />
                </FormField>

                <FormField label="Phone Number">
                  <input
                    type="text"
                    className="form-input"
                    placeholder="+1 (555) 234-5678"
                    value={manualForm.phone}
                    onChange={(e) => setManualForm({ ...manualForm, phone: e.target.value })}
                  />
                </FormField>
              </div>

              <div className="form-grid-2">
                <FormField label="LinkedIn Profile URL (Optional)">
                  <input
                    type="url"
                    className="form-input"
                    placeholder="https://linkedin.com/in/username"
                    value={manualForm.linkedInUrl}
                    onChange={(e) => setManualForm({ ...manualForm, linkedInUrl: e.target.value })}
                  />
                </FormField>

                <FormField label="Portfolio / GitHub URL (Optional)">
                  <input
                    type="url"
                    className="form-input"
                    placeholder="https://github.com/username"
                    value={manualForm.portfolioUrl}
                    onChange={(e) => setManualForm({ ...manualForm, portfolioUrl: e.target.value })}
                  />
                </FormField>
              </div>

              <FormField label="Additional Notes & Background">
                <textarea
                  className="form-textarea"
                  rows={3}
                  placeholder="Initial recruiter notes, referral background, or specialized domain achievements..."
                  value={manualForm.additionalNotes}
                  onChange={(e) => setManualForm({ ...manualForm, additionalNotes: e.target.value })}
                />
              </FormField>
            </div>

            <div className="card-footer" style={{ justifyContent: 'flex-end' }}>
              <Button variant="primary" icon={<UserPlus size={15} />} type="submit">
                Create Candidate Portfolio
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

export default AddCandidatePage;
