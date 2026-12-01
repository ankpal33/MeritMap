import React, { useState, useEffect } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { Sparkles, Plus, Briefcase, Users, CalendarCheck, Clock, ArrowUpRight } from 'lucide-react';
import { MetricCardsGrid } from '../../components/dashboard/MetricCardsGrid';
import { PipelineFunnel } from '../../components/dashboard/PipelineFunnel';
import { RecentPositionsTable } from '../../components/dashboard/RecentPositionsTable';
import { RecentActivityFeed } from '../../components/dashboard/RecentActivityFeed';
import { Button } from '../../components/common/Button';
import { positionsService } from '../../services/positionsService';

interface LayoutContext {
  onOpenCopilot: () => void;
}

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { onOpenCopilot } = useOutletContext<LayoutContext>() || {
    onOpenCopilot: () => {}
  };

  const [activeCount, setActiveCount] = useState(8);

  useEffect(() => {
    const list = positionsService.getPositions();
    const count = list.filter(
      (p) => p.status === 'Open' || p.status === 'Active' || p.status === 'Final Interviews'
    ).length;
    setActiveCount(count);
  }, []);

  return (
    <div className="dashboard-page">
      {/* Overview Greeting Header */}
      <div className="dashboard-greeting-header">
        <div className="greeting-text-group">
          <h1 className="greeting-title">
            Good morning, Alex.
          </h1>
          <p className="greeting-subtitle">
            Here's what's happening with your hiring pipeline across {activeCount} active requisitions.
          </p>
        </div>

        <div className="greeting-actions">
          <Button
            variant="secondary"
            icon={<Sparkles size={15} color="#6366f1" />}
            onClick={onOpenCopilot}
          >
            Copilot Insights
          </Button>

          <Button
            variant="primary"
            icon={<Plus size={16} />}
            onClick={() => navigate('/positions/new')}
          >
            Create Position
          </Button>
        </div>
      </div>

      {/* Summary KPI Cards Grid (4 columns) */}
      <MetricCardsGrid />

      {/* Structured Pipeline Funnel Visualizer */}
      <PipelineFunnel />

      {/* Two Column Grid: Positions Table (Left 2/3) + Activity Feed (Right 1/3) */}
      <div className="dashboard-main-grid">
        <RecentPositionsTable />
        <RecentActivityFeed />
      </div>
    </div>
  );
};

export default DashboardPage;
