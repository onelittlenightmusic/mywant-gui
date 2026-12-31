import React from 'react';
import { ExternalLink } from 'lucide-react';
import { CharacterBadge } from '@/components/dashboard/CharacterBadge';
import type { Character } from '@/types/character';
import { inkForWhite } from '@/design/accentInk';
import { classNames } from '@/utils/helpers';

/** Who speaks: their face (CharacterBadge) in the frame's column — the name
 *  is not drawn (the face says who), only given to a screen reader. */
export interface SpeechWho {
  name: string;
  avatar?: string;
  image?: string;
  shape?: Character['shape'];
  /** Off the view: which way they are (「右の方」), under the name. */
  off?: string;
  /** Their line right after another of theirs (a chat): the column kept, empty. */
  continued?: boolean;
  /** A face of another kind in place of the character's badge — a want's
   *  (its type's icon on its colour, WantSpeechFace), drawn at `faceSize`. */
  face?: (faceSize: number) => React.ReactNode;
}

/**
 * What a character says, framed the same wherever it is said — over their
 * head on the board (CanvasSpeechBubble) and as their line in a chat
 * (ChatThread) — and what a want says, the same (its tile's bubble, its
 * card's, its panel's; the want's face in the column, who.face): on the left a column, set off by a rule, with their face; on the right their words and, under them, what the words ask
 * (AskPicker) or what can be done (止める). Washed in their colour; the column
 * a little deeper. Who says what reads once, left to right.
 *
 * Without `who` it is the words alone, as before there was a column.
 * `scale` sizes it all (the board reads it at one size whatever its zoom);
 * the chat's is 1.
 */
export const SpeechFrame: React.FC<{
  color: string;
  who?: SpeechWho;
  /** The whole frame in the colour, not only its wash: a colour that says how
   *  the words feel (a want's mood). */
  tint?: boolean;
  scale?: number;
  /** The words. */
  children: React.ReactNode;
  /** Under the words: the answers, or what can be done. */
  below?: React.ReactNode;
  /** The words' own box (a bubble measures it). */
  textRef?: React.Ref<HTMLDivElement>;
  textStyle?: React.CSSProperties;
  /** The words centred (a remark over a head) or from the left (a chat line, a question). */
  align?: 'center' | 'start';
  className?: string;
  style?: React.CSSProperties;
}> = ({ color, who, tint, scale = 1, children, below, textRef, textStyle, align = 'start', className, style }) => {
  const px = (n: number) => n * scale;
  const wash = `linear-gradient(135deg, ${color}${tint ? '59' : '2e'} 0%, ${color}${tint ? '1f' : '0f'} 100%)`;
  return (
    <div // The ink is the bubble's (its design's: dark on a light one, light on a
    // dark one), not chosen here.
    className={classNames('flex', className)} style={{ background: wash, ...style }}>
      {who && (
        <div
          // Their name is not drawn: it is said to a screen reader.
          aria-label={who.name || undefined}
          className="flex shrink-0 flex-col items-center"
          style={{
            // The face alone, small and at the top, no name under it: who
            // speaks is plain from the face (and the bubble comes out of
            // them) — a narrow band, so a line of words stays a line high.
            width: px(30), padding: `${px(5)}px 0`,
            background: `${color}26`, borderRight: `${Math.max(1, px(1))}px solid ${color}66`,
          }}
        >
          {!who.continued && (who.face ? who.face(px(20)) : (
            <CharacterBadge avatar={who.avatar ?? ''} image={who.image} color={color} shape={who.shape}
              size={px(20)} strokeWidth={Math.max(1, px(1.5))} />
          ))}
        </div>
      )}
      <div className="min-w-0 flex-1" style={{ padding: `${px(5)}px ${px(10)}px ${px(below ? 7 : 5)}px` }}>
        {/* Off the view: which way they are, over the words (the band is too narrow for it). */}
        {who?.off && (
          <div className="flex items-center font-bold" style={{ fontSize: px(9.5), gap: px(2), color: inkForWhite(color), marginBottom: px(1) }}>
            {who.off}<ExternalLink style={{ width: px(9), height: px(9) }} aria-hidden />
          </div>
        )}
        <div ref={textRef} style={{ textAlign: who ? 'left' : align === 'center' ? 'center' : 'left', ...textStyle }}>{children}</div>
        {below}
      </div>
    </div>
  );
};
