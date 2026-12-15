import type { ExamplePhrase } from '../../types';

export type FormErrors = {
  text?: string;
  translation?: string;
};

export type UseExamplePhraseFormResult = {
  formData: Partial<ExamplePhrase>;
  errors: FormErrors;
  isSubmitting: boolean;
  isDeleting: boolean;
  isValid: boolean;
  handleFieldChange: <K extends keyof ExamplePhrase>(field: K, value: ExamplePhrase[K]) => void;
  handleSave: () => Promise<void>;
  handleDelete: () => Promise<void>;
};
