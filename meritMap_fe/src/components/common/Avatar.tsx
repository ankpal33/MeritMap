import React, { useState } from 'react';

export interface AvatarProps {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = 'md',
  className = ''
}) => {
  const [hasError, setHasError] = useState(false);

  const initials = name
    .split(' ')
    .map(part => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const sizeClass = `avatar-${size}`;

  if (src && !hasError) {
    return (
      <img
        src={src}
        alt={name}
        className={`avatar ${sizeClass} ${className}`.trim()}
        onError={() => setHasError(true)}
      />
    );
  }

  return (
    <div className={`avatar ${sizeClass} avatar-fallback ${className}`.trim()}>
      {initials || '?'}
    </div>
  );
};
