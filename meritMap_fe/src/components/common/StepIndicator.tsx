import React from 'react';
import { Check } from 'lucide-react';

export interface StepItem {
  id: number;
  title: string;
  subtitle: string;
}

interface StepIndicatorProps {
  steps: StepItem[];
  currentStep: number;
  onStepClick?: (stepNumber: number) => void;
  maxAccessibleStep?: number;
}

export const StepIndicator: React.FC<StepIndicatorProps> = ({
  steps,
  currentStep,
  onStepClick,
  maxAccessibleStep = currentStep
}) => {
  return (
    <div className="wizard-step-indicator" role="navigation" aria-label="Wizard Steps">
      {steps.map((step, index) => {
        const isCompleted = step.id < currentStep;
        const isActive = step.id === currentStep;
        const isClickable = onStepClick && step.id <= maxAccessibleStep;

        return (
          <React.Fragment key={step.id}>
            <div
              className={`wizard-step-node ${isActive ? 'active' : ''} ${
                isCompleted ? 'completed' : ''
              } ${isClickable ? 'clickable' : ''}`}
              onClick={() => {
                if (isClickable && onStepClick) {
                  onStepClick(step.id);
                }
              }}
              role={isClickable ? 'button' : undefined}
              tabIndex={isClickable ? 0 : undefined}
              aria-current={isActive ? 'step' : undefined}
            >
              <div className="wizard-step-circle">
                {isCompleted ? (
                  <Check size={14} strokeWidth={2.8} />
                ) : (
                  <span>{step.id}</span>
                )}
              </div>
              <div className="wizard-step-content">
                <span className="wizard-step-title">{step.title}</span>
                <span className="wizard-step-subtitle">{step.subtitle}</span>
              </div>
            </div>

            {index < steps.length - 1 && (
              <div
                className={`wizard-step-connector ${
                  step.id < currentStep ? 'completed' : ''
                }`}
                aria-hidden="true"
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
