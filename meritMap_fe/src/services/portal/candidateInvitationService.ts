import { CandidateInvitation, InvitationStatus } from '../../types';
import { candidatesService } from '../candidatesService';
import { positionsService } from '../positionsService';
import { registerHiringStateResetter } from '../hiringStateRegistry';

const INVITATIONS_STORAGE_KEY = 'meritmap_invitations_v5';

const SEED_INVITATIONS: CandidateInvitation[] = [
  {
    id: 'inv_david_kim_01',
    candidateId: 'cand_david_kim',
    candidateName: 'David Kim',
    candidateEmail: 'david.kim@example.com',
    positionId: 'pos_04',
    positionTitle: 'Senior Frontend Platform Architect',
    positionDepartment: 'Web Foundations',
    customMessage: 'Hi David, please complete your MeritMap profile to help us calibrate your architecture and frontend leadership experience.',
    status: 'Submitted',
    invitedAt: '2025-05-03T11:00:00Z',
    expiresAt: '2025-06-03T11:00:00Z',
    viewedAt: '2025-05-03T14:20:00Z',
    submittedAt: '2025-05-04T09:15:00Z',
    createdBy: 'Alex Rivera (Lead Recruiter)',
    portalUrl: '/candidate-portal/inv_david_kim_01'
  },
  {
    id: 'inv_amara_okafor_02',
    candidateId: 'cand_amara_okafor',
    candidateName: 'Amara Okafor',
    candidateEmail: 'amara.okafor@example.com',
    positionId: 'pos_02',
    positionTitle: 'Principal Product Designer',
    positionDepartment: 'Product Experience',
    customMessage: 'Welcome Amara. Please review your extracted portfolio and share insights on your enterprise design system initiatives.',
    status: 'In Progress',
    invitedAt: '2025-05-05T09:30:00Z',
    expiresAt: '2025-06-05T09:30:00Z',
    viewedAt: '2025-05-05T10:12:00Z',
    createdBy: 'Alex Rivera (Lead Recruiter)',
    portalUrl: '/candidate-portal/inv_amara_okafor_02'
  },
  {
    id: 'inv_michael_chen_03',
    candidateId: 'cand_michael_chen',
    candidateName: 'Michael Chen',
    candidateEmail: 'm.chen@example.com',
    positionId: 'pos_03',
    positionTitle: 'Lead AI / ML Research Scientist',
    positionDepartment: 'Applied AI & Reasoning',
    customMessage: 'Hello Michael, we invite you to review your credentials and answer technical questions regarding your distributed model alignment projects.',
    status: 'Invited',
    invitedAt: '2025-05-08T14:00:00Z',
    expiresAt: '2025-06-08T14:00:00Z',
    createdBy: 'Alex Rivera (Lead Recruiter)',
    portalUrl: '/candidate-portal/inv_michael_chen_03'
  }
];

class CandidateInvitationService {
  private invitations: Map<string, CandidateInvitation> = new Map();
  /** Phase 0: once memory is cleared, persistence is suspended so stored data is never overwritten. */
  private memoryCleared = false;

  constructor() {
    this.loadFromStorage();
    registerHiringStateResetter(() => this.clearInMemoryState());
  }

  /** Drops in-memory state only. Never touches localStorage (legacy data is preserved). */
  public clearInMemoryState(): void {
    this.invitations.clear();
    this.memoryCleared = true;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(INVITATIONS_STORAGE_KEY);
      if (stored) {
        const parsed: CandidateInvitation[] = JSON.parse(stored);
        parsed.forEach((inv) => this.invitations.set(inv.id, inv));
      } else {
        SEED_INVITATIONS.forEach((inv) => this.invitations.set(inv.id, inv));
        this.saveToStorage();
      }
    } catch (e) {
      console.error('Failed to load candidate invitations:', e);
      SEED_INVITATIONS.forEach((inv) => this.invitations.set(inv.id, inv));
    }
  }

  private saveToStorage(): void {
    if (this.memoryCleared) return;
    try {
      const array = Array.from(this.invitations.values());
      localStorage.setItem(INVITATIONS_STORAGE_KEY, JSON.stringify(array));
    } catch (e) {
      console.error('Failed to save candidate invitations:', e);
    }
  }

  public getInvitations(): CandidateInvitation[] {
    return Array.from(this.invitations.values()).sort(
      (a, b) => new Date(b.invitedAt).getTime() - new Date(a.invitedAt).getTime()
    );
  }

  public getInvitationById(id: string): CandidateInvitation | null {
    return this.invitations.get(id) || null;
  }

  public getInvitationsByCandidateId(candidateId: string): CandidateInvitation[] {
    return Array.from(this.invitations.values()).filter((inv) => inv.candidateId === candidateId);
  }

  public getInvitationsByPositionId(positionId: string): CandidateInvitation[] {
    return Array.from(this.invitations.values()).filter((inv) => inv.positionId === positionId);
  }

  public createInvitation(payload: {
    candidateId: string;
    positionId?: string;
    customMessage?: string;
    expiresInDays?: number;
    createdBy?: string;
  }): CandidateInvitation {
    const candidate = candidatesService.getCandidateById(payload.candidateId);
    if (!candidate) {
      throw new Error(`Candidate with ID "${payload.candidateId}" not found.`);
    }

    const posId = payload.positionId || candidate.positionId;
    const position = positionsService.getPositionById(posId);
    const posTitle = position?.title || candidate.positionTitle || 'Open Position';
    const posDept = position?.department || candidate.positionDepartment || 'Engineering';

    const now = new Date();
    const expiry = new Date();
    expiry.setDate(now.getDate() + (payload.expiresInDays || 30));

    const id = `inv_${candidate.id}_${Date.now()}`;
    const newInvitation: CandidateInvitation = {
      id,
      candidateId: candidate.id,
      candidateName: candidate.fullName,
      candidateEmail: candidate.email,
      positionId: posId,
      positionTitle: posTitle,
      positionDepartment: posDept,
      customMessage: payload.customMessage || `Welcome to MeritMap! Please complete your profile for ${posTitle}.`,
      status: 'Invited',
      invitedAt: now.toISOString(),
      expiresAt: expiry.toISOString(),
      createdBy: payload.createdBy || 'Alex Rivera (Lead Recruiter)',
      portalUrl: `/candidate-portal/${id}`
    };

    this.invitations.set(id, newInvitation);
    this.saveToStorage();

    // Log activity
    candidatesService.addCandidateActivity({
      candidateId: candidate.id,
      action: 'Portal Invitation Sent',
      description: `Invited candidate to complete self-service profile for "${posTitle}".`,
      actorName: payload.createdBy || 'Alex Rivera'
    });

    return newInvitation;
  }

  public updateStatus(id: string, status: InvitationStatus, timestamp?: string): CandidateInvitation | null {
    const inv = this.invitations.get(id);
    if (!inv) return null;

    const updated: CandidateInvitation = {
      ...inv,
      status
    };

    if (status === 'Viewed' && !inv.viewedAt) {
      updated.viewedAt = timestamp || new Date().toISOString();
    }
    if (status === 'Submitted') {
      updated.submittedAt = timestamp || new Date().toISOString();
    }

    this.invitations.set(id, updated);
    this.saveToStorage();
    return updated;
  }

  public resendInvitation(id: string): CandidateInvitation | null {
    const inv = this.invitations.get(id);
    if (!inv) return null;

    const expiry = new Date();
    expiry.setDate(new Date().getDate() + 30);

    const updated: CandidateInvitation = {
      ...inv,
      status: 'Invited',
      invitedAt: new Date().toISOString(),
      expiresAt: expiry.toISOString()
    };

    this.invitations.set(id, updated);
    this.saveToStorage();

    candidatesService.addCandidateActivity({
      candidateId: inv.candidateId,
      action: 'Portal Invitation Resent',
      description: `Resent self-service portal link with updated 30-day expiry.`,
      actorName: 'Alex Rivera'
    });

    return updated;
  }

  public revokeInvitation(id: string): CandidateInvitation | null {
    const inv = this.invitations.get(id);
    if (!inv) return null;

    const updated: CandidateInvitation = {
      ...inv,
      status: 'Revoked'
    };

    this.invitations.set(id, updated);
    this.saveToStorage();

    candidatesService.addCandidateActivity({
      candidateId: inv.candidateId,
      action: 'Portal Invitation Revoked',
      description: `Revoked candidate portal access link.`,
      actorName: 'Alex Rivera'
    });

    return updated;
  }
}

export const candidateInvitationService = new CandidateInvitationService();
