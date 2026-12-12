import React, { useCallback, useEffect, useState } from 'react';
import { useWords } from '@/lib/i18n';
import { words } from './CharacterWiringTab.i18n';
import type { Character } from '@/types/character';
import type { AnswerSpec, HearSpec, Want } from '@/types/want';
import type { WantTypeDetailResponse } from '@/types/wantType';
import { useWantStore } from '@/stores/wantStore';
import { apiClient } from '@/api/client';
import { TabContent, TabSection } from '@/components/sidebar/DetailsSidebar';
import { HearSection } from './want-details/HearSection';
import { AnswersSection, answersAsked } from './want-details/AnswersSection';
import { chatWantOf } from './CharacterChatTab';

/**
 * A character's wiring: what they hear and whom they answer — kept on their
 * mouth (their chat want, chat-<id>), as any want's is on the want: spec.hear
 * and spec.answer. What a want they hear says is said to them, for their mind
 * to answer; from outside (any-outside), anyone off the board — a person or
 * another agent alike — may talk to them (on the board's Agent Card as
 * 「…」に話しかける), and their mind's answer is the answer.
 */
export const CharacterWiringTab: React.FC<{ character: Character }> = ({ character }) => {
  const w = useWords(words);
  const wants = useWantStore(s => s.wants);
  const updateWant = useWantStore(s => s.updateWant);
  const mouth: Want | null = chatWantOf(character, wants);
  const [typeDef, setTypeDef] = useState<WantTypeDetailResponse | null>(null);
  useEffect(() => {
    const t = mouth?.metadata?.type;
    if (!t) return;
    apiClient.getWantType(t).then(setTypeDef).catch(() => {});
  }, [mouth?.metadata?.type]);

  const [hear, setHear] = useState<HearSpec[]>(mouth?.spec?.hear ?? []);
  useEffect(() => { setHear(mouth?.spec?.hear ?? []); }, [mouth?.spec?.hear]);

  const save = useCallback(async (spec: Want['spec']) => {
    const id = mouth?.metadata?.id ?? mouth?.id;
    if (!id || !mouth) return;
    await updateWant(id, { metadata: mouth.metadata, spec });
  }, [mouth, updateWant]);

  const onHearChange = useCallback(async (next: HearSpec[]) => {
    setHear(next);
    try { await save({ ...mouth?.spec, hear: next }); } catch { setHear(mouth?.spec?.hear ?? []); }
  }, [mouth, save]);

  const onAnswerChange = useCallback(async (answer: AnswerSpec | undefined) => {
    const { answer: _old, ...rest } = mouth?.spec ?? {};
    await save(answer ? { ...rest, answer } : rest);
  }, [mouth, save]);

  if (!mouth) {
    return (
      <TabContent>
        <p className="text-xs text-gray-500 dark:text-gray-400">{w.noMouth(character.name)}</p>
      </TabContent>
    );
  }
  const caps = (typeDef?.capabilities ?? []).filter(answersAsked);
  return (
    <TabContent>
      <TabSection title={w.hear}>
        <p className="mb-2 text-[11px] text-gray-500 dark:text-gray-400">
          {w.hearHint(character.name)}
        </p>
        <HearSection want={mouth} hear={hear} onHearChange={onHearChange} />
      </TabSection>
      {caps.length > 0 && (
        <TabSection title={w.answer}>
          <AnswersSection capabilities={caps} answer={mouth.spec?.answer} onChange={onAnswerChange} want={mouth}
            typeName={mouth.metadata?.type} category={typeDef?.metadata?.category} />
        </TabSection>
      )}
    </TabContent>
  );
};
