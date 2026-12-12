import { useState, useCallback } from 'react';
import { findMeaningIdentityConflict } from '../../domain/identity';
import { createMeaning, deleteMeaning, updateMeaning } from '../../services/store/commands';
import { useStore } from '../../services/store';
import { useUIStore } from '../../services/store/uiStore';
import { notification, NOTIFICATION_TYPE } from '../../services/notification';
import { DEFAULT_CEFR_LEVEL, DEFAULT_KNOWLEDGE_LEVEL, DEFAULT_POS } from '../../constants';
import type { Meaning } from '../../types';

const DEFAULTS: Partial<Meaning> = {
  pos: DEFAULT_POS,
  cefrLevel: DEFAULT_CEFR_LEVEL,
  knowledgeLvl: DEFAULT_KNOWLEDGE_LEVEL,
  exampleIds: [],
};

interface FormErrors {
  lemma?: string;
  translation?: string;
}

interface UseMeaningFormResult {
  formData: Partial<Meaning>;
  errors: FormErrors;
  isSubmitting: boolean;
  isDeleting: boolean;
  isValid: boolean;
  handleFieldChange: <K extends keyof Meaning>(field: K, value: Meaning[K]) => void;
  handleSave: () => Promise<void>;
  handleDelete: () => Promise<void>;
}

export function useMeaningForm(initial: Partial<Meaning>): UseMeaningFormResult {
  const [formData, setFormData] = useState<Partial<Meaning>>(() => ({
    ...DEFAULTS,
    ...initial,
  }));
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isValid = !!formData.lemma?.trim() && !!formData.translation?.trim();

  const isEditing = 'id' in initial && !!initial.id;
  const initialId = ('id' in initial ? initial.id : undefined) as string | undefined;

  const handleFieldChange = useCallback(<K extends keyof Meaning>(field: K, value: Meaning[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (field === 'lemma' || field === 'translation') {
        const next = { ...prev };
        delete next[field as keyof FormErrors];
        return next;
      }
      return prev;
    });
  }, []);

  const handleSave = useCallback(async () => {
    const newErrors: FormErrors = {};
    const lemma = formData.lemma?.trim() ?? '';
    const translation = formData.translation?.trim() ?? '';

    if (!lemma) {
      newErrors.lemma = 'Required';
    }

    if (!translation) {
      newErrors.translation = 'Required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const pos = formData.pos ?? DEFAULTS.pos!;
    const conflict = findMeaningIdentityConflict({
      meanings: Object.values(useStore.getState().meanings),
      lemma,
      pos,
      excludeId: initialId,
    });

    if (conflict) {
      setErrors({ lemma: `"${conflict.lemma}" (${conflict.pos}) already exists` });
      return;
    }

    setIsSubmitting(true);

    try {
      const base: Omit<Meaning, 'id' | 'lastShowTimestamp'> = {
        lemma,
        translation,
        description: formData.description?.trim() || undefined,
        pos,
        cefrLevel: formData.cefrLevel ?? DEFAULTS.cefrLevel!,
        exampleIds: formData.exampleIds ?? DEFAULTS.exampleIds!,
        knowledgeLvl: formData.knowledgeLvl ?? DEFAULTS.knowledgeLvl!,
        showAfterTimestamp: formData.showAfterTimestamp,
      };

      if (isEditing && initialId) {
        await updateMeaning(initialId, base);
      } else {
        await createMeaning({
          ...base,
          showAfterTimestamp: base.showAfterTimestamp ?? Date.now(),
        });
      }

      notification.add({
        text: isEditing ? 'Meaning updated' : 'Meaning added',
        type: NOTIFICATION_TYPE.SUCCESS,
      });
      useUIStore.getState().setEditableMeaning(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      notification.add({
        text: 'Save error',
        type: NOTIFICATION_TYPE.ERROR,
        description: message,
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, isEditing, initialId]);

  const handleDelete = useCallback(async () => {
    if (!isEditing || !initialId) return;

    setIsDeleting(true);

    try {
      await deleteMeaning(initialId);
      notification.add({
        text: 'Meaning deleted',
        type: NOTIFICATION_TYPE.SUCCESS,
      });
      useUIStore.getState().setEditableMeaning(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      notification.add({
        text: 'Delete error',
        type: NOTIFICATION_TYPE.ERROR,
        description: message,
      });
    } finally {
      setIsDeleting(false);
    }
  }, [isEditing, initialId]);

  return {
    formData,
    errors,
    isSubmitting,
    isDeleting,
    isValid,
    handleFieldChange,
    handleSave,
    handleDelete,
  };
}
