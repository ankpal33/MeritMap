import React, { useState, KeyboardEvent } from 'react';
import { X, Plus } from 'lucide-react';

interface SkillTagInputProps {
  skills: string[];
  onChange: (skills: string[]) => void;
  placeholder?: string;
  suggestedSkills?: string[];
  maxSkills?: number;
  disabled?: boolean;
}

export const SkillTagInput: React.FC<SkillTagInputProps> = ({
  skills,
  onChange,
  placeholder = 'Type skill and press Enter or comma...',
  suggestedSkills = [],
  maxSkills = 20,
  disabled = false
}) => {
  const [inputValue, setInputValue] = useState('');

  const addSkill = (skillName: string) => {
    const trimmed = skillName.trim();
    if (!trimmed) return;
    if (skills.includes(trimmed)) return;
    if (skills.length >= maxSkills) return;
    onChange([...skills, trimmed]);
    setInputValue('');
  };

  const removeSkill = (indexToRemove: number) => {
    onChange(skills.filter((_, idx) => idx !== indexToRemove));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkill(inputValue);
    } else if (e.key === 'Backspace' && !inputValue && skills.length > 0) {
      removeSkill(skills.length - 1);
    }
  };

  const availableSuggestions = suggestedSkills.filter(
    (s) => !skills.some((existing) => existing.toLowerCase() === s.toLowerCase())
  );

  return (
    <div className="skill-tag-container">
      <div className="skill-tag-input-box">
        <div className="skill-tag-list">
          {skills.map((skill, index) => (
            <span key={`${skill}-${index}`} className="skill-chip">
              <span className="skill-chip-text">{skill}</span>
              {!disabled && (
                <button
                  type="button"
                  className="skill-chip-remove-btn"
                  onClick={() => removeSkill(index)}
                  aria-label={`Remove skill ${skill}`}
                >
                  <X size={12} />
                </button>
              )}
            </span>
          ))}

          {!disabled && (
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={() => {
                if (inputValue.trim()) {
                  addSkill(inputValue);
                }
              }}
              placeholder={skills.length === 0 ? placeholder : 'Add another...'}
              className="skill-tag-native-input"
            />
          )}
        </div>
      </div>

      {availableSuggestions.length > 0 && !disabled && (
        <div className="skill-suggestions-row">
          <span className="skill-suggestions-label">Suggestions:</span>
          {availableSuggestions.slice(0, 6).map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              className="skill-suggestion-pill"
              onClick={() => addSkill(suggestion)}
            >
              <Plus size={11} />
              <span>{suggestion}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
