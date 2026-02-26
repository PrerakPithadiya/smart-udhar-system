import React from 'react';
import * as Icons from 'lucide-react';

interface IconProps extends React.SVGProps<SVGSVGElement> {
  name: string;
  size?: number | string;
}

export const Icon: React.FC<IconProps> = ({ name, size = 24, className, ...props }) => {
  // Lucide icons are exported as pascal case, e.g. "Activity"
  // We need to map generic string names (often camel or kebab) to PascalCase
  const pascalName = name.charAt(0).toUpperCase() + name.slice(1).replace(/-([a-z])/g, (g) => g[1].toUpperCase());
  
  const LucideIcon = (Icons as any)[pascalName] || Icons.HelpCircle;

  return <LucideIcon size={size} className={className} {...props} />;
};