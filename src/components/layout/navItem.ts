import type { IconComponent } from '@/components/ui/icons';

/** A top-level destination shown in the tab bar or side rail. */
export interface NavItem {
  key: string;
  label: string;
  Icon: IconComponent;
}
