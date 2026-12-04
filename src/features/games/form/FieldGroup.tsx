import type { ReactNode } from 'react';

import {FormField,type FieldValidation} from '@/components/ui/FormField';

/** Label above a non-text control (segmented control, picker row). */
export function FieldGroup({ label, children,...validation }: { label: string; children: ReactNode }&FieldValidation) {
  return (
    <FormField label={label} {...validation}>
      {children}
    </FormField>
  );
}
