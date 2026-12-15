import { useState, useCallback, useRef, useEffect } from 'react';
import { Modal, Button, InputText } from '@shared/components';
import type { InputTextHandle } from '@shared/components';
import { useUIStore } from '../../services/store/useUIStore';
import { useStore } from '../../services/store';
import { applyImport } from '../../services/store/commands';
import { IMPORT_ERROR_CODE } from '../../domain/constants';
import { formatImportSummary, makeImportError, planImport } from '../../domain/import';
import type { ImportError } from '../../domain/types';
import { parseImportText } from './importParser';
import type { BlockError } from './types';
import { notification, NOTIFICATION_TYPE } from '../../services/notification';
import { getErrorMessage } from '@shared/helpers';

import './ImportModal.css';

const toImportError = (error: BlockError): ImportError => (
  makeImportError(IMPORT_ERROR_CODE.PARSE, error.error, {
    blockIndex: error.blockIndex,
    rawText: error.rawText,
  })
);

const buildErrorText = (errors: ImportError[]): string => (
  errors
    .map((error) => {
      const blockLabel = error.blockIndex === undefined ? '' : `# Block ${error.blockIndex + 1}: `;
      const rawText = error.rawText ? `\n${error.rawText}` : '';

      return `${blockLabel}${error.message}${rawText}`;
    })
    .join('\n\n')
);

export function ImportModal() {
  const setImportModalOpen = useUIStore((s) => s.setImportModalOpen);
  const [text, setText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<InputTextHandle>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleClose = useCallback(() => {
    setImportModalOpen(false);
  }, [setImportModalOpen]);

  const handleImport = useCallback(async () => {
    const { meanings: entries, errors: parseErrors } = parseImportText(text);
    const { meanings, phrases } = useStore.getState();

    if (entries.length === 0 && parseErrors.length > 0) {
      setText(buildErrorText(parseErrors.map(toImportError)));
      inputRef.current?.focus();
      return;
    }

    setIsSubmitting(true);

    try {
      const plan = planImport({
        entries,
        currentMeanings: Object.values(meanings),
        currentPhrases: Object.values(phrases),
      });
      const errors = [...parseErrors.map(toImportError), ...plan.errors];
      const result = await applyImport({ ...plan, errors });
      const summary = formatImportSummary(result);
      const conflictDescription = result.translationConflicts > 0
        ? `${result.translationConflicts} translation conflict(s): existing translations were kept.`
        : undefined;

      if (result.errors.length > 0) {
        setText(buildErrorText(result.errors));
        notification.add({
          text: `${summary}. ${result.errors.length} block(s) with errors.`,
          type: NOTIFICATION_TYPE.ERROR,
          description: conflictDescription,
        });
        inputRef.current?.focus();
        return;
      }

      notification.add({
        text: `${summary}.`,
        type: NOTIFICATION_TYPE.SUCCESS,
        description: conflictDescription,
      });
      setImportModalOpen(false);
    } catch (error) {
      notification.add({
        text: 'Save error',
        type: NOTIFICATION_TYPE.ERROR,
        description: getErrorMessage(error),
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [text, setImportModalOpen]);

  const actions = (
    <>
      <Button variant="secondary" onClick={handleClose} disabled={isSubmitting}>
        Close
      </Button>
      <Button onClick={handleImport} disabled={isSubmitting}>
        {isSubmitting ? 'Importing...' : 'Import'}
      </Button>
    </>
  );

  return (
    <Modal isOpen onClose={handleClose} className="import-modal" actions={actions} title="Add Meanings">
      <InputText
        ref={inputRef}
        name="import"
        className="import-modal__textarea"
        value={text}
        onChange={setText}
        placeholder={`lemma\ntranslation\npos|cefrLevel\nexample --- translation\n\nlemma\ntranslation\npos|cefrLevel\n=\ndescription\n=\nexample --- translation`}
        standard
      />
    </Modal>
  );
}
