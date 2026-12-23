import {
  Car,
  Cpu,
  Hammer,
  Sparkles,
  Trees,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import type { ServiceCategory } from '../types';

interface CategoryIconProps {
  category: ServiceCategory;
  className?: string;
}

export function CategoryIcon({ category, className = 'h-4 w-4' }: CategoryIconProps) {
  switch (category) {
    case 'drivers':
      return <Car className={className} aria-hidden="true" />;
    case 'electricians':
      return <Zap className={className} aria-hidden="true" />;
    case 'plumbers':
      return <Wrench className={className} aria-hidden="true" />;
    case 'ac_appliance':
      return <Wind className={className} aria-hidden="true" />;
    case 'carpenters_masons':
      return <Hammer className={className} aria-hidden="true" />;
    case 'home_cleaning':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'gardening_outdoor':
      return <Trees className={className} aria-hidden="true" />;
    case 'other_technicians':
    default:
      return <Cpu className={className} aria-hidden="true" />;
  }
}
