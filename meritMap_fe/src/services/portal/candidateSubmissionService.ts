import {
  CandidateProfileSubmission,
  CandidateSubmissionReview,
  ReviewDecision,
  Candidate
} from '../../types';
import { candidatePortalService } from './candidatePortalService';
import { candidatesService } from '../candidatesService';
import { registerHiringStateResetter } from '../hiringStateRegistry';

const REVIEWS_STORAGE_KEY = 'meritmap_submission_reviews_v5';

class CandidateSubmissionService {
  private reviews: Map<string, CandidateSubmissionReview> = new Map();
  /** Phase 0: once memory is cleared, persistence is suspended so stored data is never overwritten. */
  private memoryCleared = false;

  constructor() {
    this.loadFromStorage();
    registerHiringStateResetter(() => this.clearInMemoryState());
  }

  /** Drops in-memory state only. Never touches localStorage (legacy data is preserved). */
  public clearInMemoryState(): void {
    this.reviews.clear();
    this.memoryCleared = true;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(REVIEWS_STORAGE_KEY);
      if (stored) {
        const parsed: CandidateSubmissionReview[] = JSON.parse(stored);
        parsed.forEach((rev) => this.reviews.set(rev.submissionId, rev));
      }
    } catch (e) {
      console.error('Failed to load submission reviews:', e);
    }
  }

  private saveToStorage(): void {
    if (this.memoryCleared) return;
    try {
      const array = Array.from(this.reviews.values());
      localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(array));
    } catch (e) {
      console.error('Failed to save submission reviews:', e);
    }
  }

  public getSubmissionForCandidate(candidateId: string): CandidateProfileSubmission | null {
    return candidatePortalService.getSubmissionByCandidateId(candidateId);
  }

  public getReviewForSubmission(submissionId: string): CandidateSubmissionReview | null {
    return this.reviews.get(submissionId) || null;
  }

  /**
   * Recruiter accepts a specific field or item correction from candidate submission.
   * Syncs the verified update into the active candidate portfolio and logs provenance.
   */
  public acceptFieldCorrection(
    submissionId: string,
    fieldKey: string,
    reviewerNotes?: string,
    reviewerName: string = 'Alex Rivera (Lead Recruiter)'
  ): CandidateProfileSubmission | null {
    const submission = candidatePortalService.getSubmissionById(submissionId);
    if (!submission) return null;

    // Update field provenance
    if (submission.provenanceMap[fieldKey]) {
      submission.provenanceMap[fieldKey].reviewStatus = 'Accepted';
      submission.provenanceMap[fieldKey].recruiterNotes = reviewerNotes;
    }

    // Apply change to candidate record in candidatesService
    const cand = candidatesService.getCandidateById(submission.candidateId);
    if (cand) {
      const updates: Partial<Candidate> = {};
      const personal = submission.personalDetails;

      if (fieldKey === 'fullName') updates.fullName = personal.fullName;
      if (fieldKey === 'email') updates.email = personal.email;
      if (fieldKey === 'phone') updates.phone = personal.phone;
      if (fieldKey === 'location') updates.location = personal.location;
      if (fieldKey === 'currentDesignation') updates.designation = personal.currentDesignation;
      if (fieldKey === 'totalExperience') updates.totalExperience = personal.totalExperience;
      if (fieldKey === 'professionalSummary') {
        updates.extractedProfile = {
          ...cand.extractedProfile,
          summary: personal.professionalSummary
        };
      }

      candidatesService.updateCandidate(cand.id, updates);

      // Log activity
      candidatesService.addCandidateActivity({
        candidateId: cand.id,
        action: 'Candidate Submission Field Accepted',
        description: `Recruiter accepted candidate-provided "${fieldKey}" update.`,
        actorName: reviewerName
      });
    }

    candidatePortalService.saveDraft(submission);
    return submission;
  }

  /**
   * Recruiter rejects a specific field correction.
   */
  public rejectFieldCorrection(
    submissionId: string,
    fieldKey: string,
    reviewerNotes?: string,
    reviewerName: string = 'Alex Rivera (Lead Recruiter)'
  ): CandidateProfileSubmission | null {
    const submission = candidatePortalService.getSubmissionById(submissionId);
    if (!submission) return null;

    if (submission.provenanceMap[fieldKey]) {
      submission.provenanceMap[fieldKey].reviewStatus = 'Rejected';
      submission.provenanceMap[fieldKey].recruiterNotes = reviewerNotes;
    }

    candidatePortalService.saveDraft(submission);
    return submission;
  }

  /**
   * Recruiter marks the entire submission as Reviewed & Calibrated.
   */
  public completeSubmissionReview(
    submissionId: string,
    overallNotes: string,
    reviewerName: string = 'Alex Rivera (Lead Recruiter)'
  ): CandidateSubmissionReview {
    const submission = candidatePortalService.getSubmissionById(submissionId);
    if (!submission) {
      throw new Error(`Submission with ID "${submissionId}" not found.`);
    }

    const reviewId = `rev_${submission.id}_${Date.now()}`;
    const review: CandidateSubmissionReview = {
      id: reviewId,
      submissionId: submission.id,
      candidateId: submission.candidateId,
      reviewedBy: reviewerName,
      reviewedAt: new Date().toISOString(),
      overallNotes,
      status: 'Approved',
      fieldDecisions: {}
    };

    this.reviews.set(submission.id, review);
    this.saveToStorage();

    submission.status = 'Reviewed';
    candidatePortalService.saveDraft(submission);

    // Update candidate status to Shortlisted or Verified
    candidatesService.updateVerificationStatus(submission.candidateId, 'Verified');
    candidatesService.addCandidateActivity({
      candidateId: submission.candidateId,
      action: 'Candidate Submission Review Completed',
      description: `Lead recruiter reviewed self-service portfolio and questionnaire responses: "${overallNotes}".`,
      actorName: reviewerName
    });

    return review;
  }
}

export const candidateSubmissionService = new CandidateSubmissionService();
