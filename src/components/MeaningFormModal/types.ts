import type { Meaning } from '../../types';

export type FormErrors = {
  lemma?: string;
  translation?: string;
};

export type UseMeaningFormResult = {
  formData: Partial<Meaning>;
  errors: FormErrors;
  isSubmitting: boolean;
  isDeleting: boolean;
  isValid: boolean;
  handleFieldChange: <K extends keyof Meaning>(field: K, value: Meaning[K]) => void;
  handleSave: () => Promise<void>;
  handleDelete: () => Promise<void>;
};
