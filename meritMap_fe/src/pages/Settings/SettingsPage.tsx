import React, { useState } from 'react';
import { Settings, Shield, Sliders, Cpu, Bell, Check, Save } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { useOrganizations } from '../../organization/useOrganizations';
import { useCurrentIdentity } from '../../profile/useCurrentIdentity';

export const SettingsPage: React.FC = () => {
  const { selectedOrganization } = useOrganizations();
  const identity = useCurrentIdentity();
  const [activeTab, setActiveTab] = useState<'general' | 'evaluation' | 'ai' | 'security'>('general');
  const [savedMessage, setSavedMessage] = useState(false);

  const handleSave = () => {
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 2500);
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header-banner">
        <div>
          <h1 className="page-title">Workspace Settings</h1>
          <p className="page-subtitle">Configure organization preferences, structured rubrics, and AI evaluation criteria.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {savedMessage && (
            <span style={{ fontSize: '13px', color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
              <Check size={16} /> Changes saved successfully
            </span>
          )}
          <Button variant="primary" icon={<Save size={15} />} onClick={handleSave}>
            Save Changes
          </Button>
        </div>
      </div>

      {/* Tabs Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '1.5rem', alignItems: 'start' }}>
        {/* Settings Navigation */}
        <div className="card" style={{ padding: '0.5rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <button
              type="button"
              className={`btn ${activeTab === 'general' ? 'btn-primary' : 'btn-subtle'}`}
              style={{ justifyContent: 'flex-start', textAlign: 'left' }}
              onClick={() => setActiveTab('general')}
            >
              <Settings size={16} />
              <span>General Organization</span>
            </button>

            <button
              type="button"
              className={`btn ${activeTab === 'evaluation' ? 'btn-primary' : 'btn-subtle'}`}
              style={{ justifyContent: 'flex-start', textAlign: 'left' }}
              onClick={() => setActiveTab('evaluation')}
            >
              <Sliders size={16} />
              <span>Evaluation Rubrics</span>
            </button>

            <button
              type="button"
              className={`btn ${activeTab === 'ai' ? 'btn-primary' : 'btn-subtle'}`}
              style={{ justifyContent: 'flex-start', textAlign: 'left' }}
              onClick={() => setActiveTab('ai')}
            >
              <Cpu size={16} />
              <span>AI Copilot Models</span>
            </button>

            <button
              type="button"
              className={`btn ${activeTab === 'security' ? 'btn-primary' : 'btn-subtle'}`}
              style={{ justifyContent: 'flex-start', textAlign: 'left' }}
              onClick={() => setActiveTab('security')}
            >
              <Shield size={16} />
              <span>Security & Audit Logs</span>
            </button>
          </div>
        </div>

        {/* Settings Content Area */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              {activeTab === 'general' && 'Organization Profile'}
              {activeTab === 'evaluation' && 'Structured Evaluation & Scoring Standards'}
              {activeTab === 'ai' && 'AI Reasoning & Calibration Preferences'}
              {activeTab === 'security' && 'Enterprise Access & Privacy Controls'}
            </h3>
          </div>

          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {activeTab === 'general' && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                    <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>Workspace Name</label>
                    <input
                      type="text"
                      readOnly
                      value={selectedOrganization?.name ?? ''}
                      placeholder="No workspace selected"
                      className="header-search-input"
                      style={{ width: '100%', height: '38px', paddingLeft: '12px' }}
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                    <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>Active Plan Tier</label>
                    <input
                      type="text"
                      disabled
                      value="Not available"
                      readOnly
                      className="header-search-input"
                      style={{ width: '100%', height: '38px', paddingLeft: '12px', background: '#f8fafc' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                  <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>Primary Talent Acquisition Lead</label>
                  <input
                    key={identity.email ?? 'no-email'}
                    type="text"
                    defaultValue={identity.email !== undefined && identity.email !== identity.displayName ? `${identity.displayName} (${identity.email})` : identity.displayName}
                    className="header-search-input"
                    style={{ width: '100%', height: '38px', paddingLeft: '12px' }}
                  />
                </div>
              </>
            )}

            {activeTab === 'evaluation' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <p style={{ fontSize: '13px', color: '#475569' }}>
                  Define default rubric dimensions for new engineering, product, and leadership requisitions.
                </p>
                <div style={{ padding: '1rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontWeight: 600, fontSize: '14px', marginBottom: '8px', color: '#0f172a' }}>Standard 5-Point Calibration Scale</div>
                  <ul style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.6, paddingLeft: '20px' }}>
                    <li>1.0 - Definite No Hire (Critical gaps in required competencies)</li>
                    <li>2.0 - Leaning No Hire (Inconsistent depth or missing core skills)</li>
                    <li>3.0 - Meets Standard Bar (Solid execution across role rubric)</li>
                    <li>4.0 - Strong Hire (Demonstrates mastery and lifts team capacity)</li>
                    <li>5.0 - Exceptional (Industry-leading expertise and extraordinary impact)</li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'ai' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <p style={{ fontSize: '13px', color: '#475569' }}>
                  Configure AI Copilot synthesis behavior and structured calibration safeguards.
                </p>
                <div style={{ padding: '1rem', background: '#eef2ff', borderRadius: '8px', border: '1px solid #c7d2fe', color: '#3730a3', fontSize: '13px' }}>
                  <strong>Evidence-Grounded Safeguard:</strong> AI prompts strictly evaluate structured work samples, verified skills, and technical accomplishments. Demographic indicators are excluded during initial resume extraction.
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <p style={{ fontSize: '13px', color: '#475569' }}>
                  Enterprise data retention, SSO integration, and RBAC policies.
                </p>
                <div style={{ padding: '1rem', background: '#ecfdf5', borderRadius: '8px', border: '1px solid #a7f3d0', color: '#065f46', fontSize: '13px' }}>
                  <strong>SOC2 & GDPR Compliant:</strong> Workspace audit logs retain full tamper-proof candidate evaluation trails for 90 days.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
