import {
  BookOpen,
  BrickWall,
  Bug,
  Camera,
  Car,
  Cctv,
  ChefHat,
  Cpu,
  Flame,
  Hammer,
  HeartHandshake,
  Home,
  Laptop,
  PaintRoller,
  PanelTop,
  Scissors,
  Settings,
  Shirt,
  Sparkles,
  Sun,
  Trees,
  Truck,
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
    case 'masons_tilers':
      return <BrickWall className={className} aria-hidden="true" />;
    case 'painters':
      return <PaintRoller className={className} aria-hidden="true" />;
    case 'welders_metal':
      return <Flame className={className} aria-hidden="true" />;
    case 'aluminum_glass':
      return <PanelTop className={className} aria-hidden="true" />;
    case 'roofing_ceiling':
      return <Home className={className} aria-hidden="true" />;
    case 'mechanics_auto':
      return <Settings className={className} aria-hidden="true" />;
    case 'cctv_security':
      return <Cctv className={className} aria-hidden="true" />;
    case 'solar_power':
      return <Sun className={className} aria-hidden="true" />;
    case 'it_computer':
      return <Laptop className={className} aria-hidden="true" />;
    case 'home_cleaning':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'gardening_outdoor':
      return <Trees className={className} aria-hidden="true" />;
    case 'pest_control':
      return <Bug className={className} aria-hidden="true" />;
    case 'movers_delivery':
      return <Truck className={className} aria-hidden="true" />;
    case 'cooks_catering':
      return <ChefHat className={className} aria-hidden="true" />;
    case 'caregivers_nannies':
      return <HeartHandshake className={className} aria-hidden="true" />;
    case 'tutors_education':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'beauty_grooming':
      return <Scissors className={className} aria-hidden="true" />;
    case 'tailors_laundry':
      return <Shirt className={className} aria-hidden="true" />;
    case 'photography_events':
      return <Camera className={className} aria-hidden="true" />;
    case 'other_technicians':
    default:
      return <Cpu className={className} aria-hidden="true" />;
  }
}
