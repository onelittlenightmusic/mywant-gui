import React, { createContext, useContext, useEffect, useState } from 'react';
import { classNames } from '@/utils/helpers';
import { createPortal } from 'react-dom';
import { usePanelAtBottom } from '@/hooks/useDisplaySettings';
import { HostFramedPanel, nativePanelPage } from '@/lib/nativeHost';
import { PanelCloseButton } from './PanelCloseButton';
import { Slot } from '@/extensions/Slot';
import { extensionSlot, type PanelSubject } from '@/extensions/registry';

/** The room beside the name for the subject's mark — the row's own height,
 *  less a little so the mark's shadow stays inside it. */
const MARK_SIZE = 40;

/** The mark as the head of a want's panel (hero): big, its lower half over its card. */
const HERO_SIZE = 104;

/** Whether an extension draws the subject's mark — the hero head needs one. */
export const hasIdentityMark = () => extensionSlot('panelIdentityMark').length > 0;

/**
 * A want's panel head over its card (hero): its mark big, its lower half
 * over the card's top edge; its name beside it and what it is saying under
 * the name, both clear of the card; the way out at the row's end. The mark
 * takes only its upper half of the row's height, so the card starts there
 * (or under the words, when they are taller).
 */
export const PanelIdentityHero: React.FC<{ title: string; subject: PanelSubject; onClose?: () => void }> = ({ title, subject, onClose }) => {
  const says = extensionSlot('panelIdentitySpeech').length > 0;
  return (
    <div className="relative z-20 flex items-start gap-3 px-1 pb-2 min-w-0">
      <div className="shrink-0" style={{ width: HERO_SIZE, height: HERO_SIZE / 2 }}>
        <div className="rounded-[24px] shadow-lg" style={{ width: HERO_SIZE, height: HERO_SIZE }}>
          <Slot name="panelIdentityMark" subject={subject} size={HERO_SIZE} />
        </div>
      </div>
      <div className="flex-1 min-w-0 space-y-1">
        <h2 className="text-lg font-bold leading-tight text-gray-900 dark:text-white truncate" title={title}>{title}</h2>
        {says && <Slot name="panelIdentitySpeech" subject={subject} />}
      </div>
      {onClose && <div className="self-start shrink-0"><PanelCloseButton onClick={onClose} /></div>}
    </div>
  );
};

/**
 * What this panel is about, and the way out of it.
 *
 * Both detail panels open with a card — the want's own tile, the thing's own
 * badge — and the frame used to repeat the name underneath in a bar of its own.
 * Taking that bar away (RightSidebar's `chromeless`) left each panel to say who
 * it was itself, and they promptly said it differently: one grew a line on its
 * card, the other kept the frame's header, and the two closes were a 44px
 * button in one and a 32px one in the other.
 *
 * So it is one component. A panel that opens on a card puts this above it and
 * gets the same name in the same place with the same way out, and there is no
 * second implementation to drift from the first.
 */
export const PanelIdentityRow: React.FC<{
  /** The name of the thing this panel is about. Empty for a panel that says it
   *  itself — a form's own first line is a better caption than a repeated one. */
  title: string;
  /** Dismiss the panel. Absent means the frame still draws its own close. */
  onClose?: () => void;
  /**
   * Controls that belong beside the way out — a form's submit.
   *
   * Here rather than in the frame's header bar because that bar is what a
   * panel gives up to be chromeless, and a form has to give it up for the same
   * reason a detail panel did: otherwise its close sits somewhere different
   * from every other panel's (at the BOTTOM of the sidebar, in this layout),
   * and the one row this file exists to enforce is enforced for all but two
   * screens.
   */
  actions?: React.ReactNode;
  /**
   * What the panel is about, for an extension to draw before the name (the
   * panelIdentityMark slot). Nothing is drawn in the public edition.
   */
  subject?: PanelSubject;
}> = ({ title, onClose, actions, subject }) => {
  // A subject with something to say (a want): its tile with its name under
  // it, and the rest of the row its bubble's — the name no longer takes the
  // room beside the tile that the line is read in.
  const says = !!subject && extensionSlot('panelIdentitySpeech').length > 0
    && extensionSlot('panelIdentityMark').length > 0;
  return (
  // 50px is what the close button (min-h-[44px]) plus this row's own padding
  // comes to. Without a floor, a panel that cannot be closed — the Web Want
  // detail follows the focused card and has no way out — drew a shorter row,
  // and its name sat 13px above every other panel's name. The row is the same
  // row whether or not there is a button in it.
  <div className="flex items-center gap-2 pb-1.5 min-h-[50px] min-w-0">
    {says ? (
      <>
        <MarkWithName subject={subject!} name={title} size={MARK_SIZE} />
        <div className="flex-1 min-w-0">
          <Slot name="panelIdentitySpeech" subject={subject!} />
        </div>
      </>
    ) : (
      <>
        {subject && extensionSlot('panelIdentityMark').length > 0 && (
          <div className="shrink-0" style={{ width: MARK_SIZE, height: MARK_SIZE }}>
            <Slot name="panelIdentityMark" subject={subject} size={MARK_SIZE} />
          </div>
        )}
        <h2 className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate min-w-0 flex-1">
          {title}
        </h2>
      </>
    )}
    {actions && <div className="flex items-stretch gap-0 shrink-0">{actions}</div>}
    {onClose && <PanelCloseButton onClick={onClose} />}
  </div>
  );
};

/** What a subject is called, for a row that names it under its tile. */
function subjectName(subject: PanelSubject): string {
  if (subject.kind === 'want') return subject.want.metadata?.name || '';
  if (subject.kind === 'thing') return subject.record.value;
  if (subject.kind === 'character') return subject.character.name;
  return subject.name;
}

/** The subject's tile with its name under it, small: the head of a row
 *  whose room beside the tile is its bubble's. */
const MarkWithName: React.FC<{ subject: PanelSubject; name?: string; size: number; inert?: boolean }> = ({ subject, name, size, inert }) => (
  <div className="shrink-0 flex flex-col items-center" style={{ width: size + 32 }}>
    <div style={{ width: size, height: size }}>
      <Slot name="panelIdentityMark" subject={subject} size={size} inert={inert} />
    </div>
    <div className="mt-0.5 w-full text-center text-[10px] leading-tight font-medium text-gray-700 dark:text-gray-200 truncate"
      title={name || subjectName(subject)}>
      {name || subjectName(subject)}
    </div>
  </div>
);

/** A corner card's first row, in the card's own px (it is drawn 420 wide). */
export const CARD_IDENTITY_ROW = 56;

/**
 * The subject as its panel's first row opens — its tile, and what it is
 * saying beside it — for a corner card to wear over the card itself: the same
 * two, so the card that floats is the panel's head as well as its card.
 */
export const SubjectSays: React.FC<{ subject: PanelSubject; size?: number; inert?: boolean }> = ({ subject, size = 34, inert }) => (
  <div className="flex items-center gap-2 min-w-0 px-2" style={{ height: CARD_IDENTITY_ROW }}>
    {extensionSlot('panelIdentityMark').length > 0 && <MarkWithName subject={subject} size={size} inert={inert} />}
    {extensionSlot('panelIdentitySpeech').length > 0 && (
      <div className="flex-1 min-w-0">
        <Slot name="panelIdentitySpeech" subject={subject} />
      </div>
    )}
  </div>
);

/**
 * A detail panel with the identity row above it, and nothing else between it
 * and the frame.
 *
 * The row above is the whole of a detail panel's chrome now (RightSidebar's
 * `chromeless`), and every page that opens one wants exactly the same thing:
 * the name, the way out, then the panel. Doing that here rather than inside
 * each of nine sidebars is what keeps the close in one place across all of
 * them — the drift this file exists to prevent was two panels, and there is no
 * reason to wait for nine.
 *
 * The panels that already carry their own row — the want's and the thing's,
 * where it is glued to a card that moves with the layout — are not wrapped.
 * They render the same component in the same geometry.
 */
/**
 * Where a panel's primary action is drawn, for whatever is inside it.
 *
 * A form's submit belongs on the same side as the header — the frame's own bar
 * already moves there (RightSidebar's order-last), and a board whose chrome
 * gathers at the bottom should not have one panel's Add button sitting at the
 * top of the screen on its own. The close is the exception and stays in the
 * identity row: a way out that moves is a way out you have to look for.
 *
 * A panel that owns its PanelShell passes `actions` and never touches this. A
 * panel that is CONTENT inside somebody else's shell — the thing form, which
 * the sidebar host wraps — cannot pass a prop up, and lifting its submit to
 * the host would take the form's own state with it. So the shell publishes the
 * slot and the content fills it from where it is (see PanelActions).
 */
const PanelActionsSlot = createContext<{ el: HTMLElement | null; placement: PanelActionsPlacement }>({
  el: null,
  placement: 'row',
});

/** Where the shell is drawing its actions: beside the close, or in a bar of
 *  their own along the bottom. The two have different room in them, and
 *  content that fills the slot needs to know which it is in. */
export type PanelActionsPlacement = 'row' | 'bar';

/**
 * The shape of a panel's primary action — the Add on both forms.
 *
 * Here rather than in either form, because the two are meant to be one button
 * and were written out twice; the second copy had already drifted into a
 * rounded pill before they were brought back together, and a shape kept in two
 * files is a shape that will drift again.
 *
 * The width is a floor, not a size. Labels differ — ADD, UPDATE, REMEMBER —
 * and a button that is only as wide as its own word makes the same action look
 * like a different one in each panel, and the shorter ones too small to aim
 * at. Everything past the floor is the word's own.
 */
export const PANEL_ACTION_BUTTON =
  'sidebar-focus-ring flex flex-col items-center justify-center gap-0.5 '
  + 'px-5 min-w-28 h-full transition-all duration-150 shrink-0';

export const usePanelActionsPlacement = (): PanelActionsPlacement =>
  useContext(PanelActionsSlot).placement;

/** Put these controls wherever this panel's shell draws its actions. Renders
 *  them in place when there is no shell, so a panel used bare still works. */
export const PanelActions: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { el } = useContext(PanelActionsSlot);
  return el ? createPortal(children, el) : <>{children}</>;
};

export const PanelShell: React.FC<{
  title: string;
  onClose?: () => void;
  actions?: React.ReactNode;
  subject?: PanelSubject;
  /** The actions in the top row even when a panel's tabs go along the bottom
   *  (Add Want, laid as a want's details are: nothing under their tabs). */
  actionsInRow?: boolean;
  children: React.ReactNode;
}> = ({ title, onClose, actions, subject, actionsInRow, children }) => {
  const isBottom = usePanelAtBottom() && !actionsInRow;
  const framed = useContext(HostFramedPanel);
  // Nothing left for the row to hold: no name, no close (an app's sheet has
  // its own way out), the actions down in the bar. Drawn anyway it was an
  // empty 62px band at the top of the sheet.
  // Add Want's row (actionsInRow) is empty too once its buttons have gone
  // elsewhere — the app's dock, beside the type's card.
  const rowEmpty = !title && (isBottom || (actionsInRow && !actions)) && (framed || !onClose);
  // The bar's own clearance of the screen's bottom edge — none on a panel page
  // in an app's sheet, whose frame already keeps clear of it (and of the pill).
  const barEdge = nativePanelPage ? '0px' : 'env(safe-area-inset-bottom, 0px)';
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  // Whether a panel has put anything in the slot. The bottom bar exists for
  // that and for `actions`; with neither it was an empty 50px band under the
  // panel (the thing detail, which has no actions, wore one).
  const [slotFilled, setSlotFilled] = useState(false);
  useEffect(() => {
    if (!slot) return;
    const look = () => setSlotFilled(slot.childElementCount > 0);
    look();
    const watch = new MutationObserver(look);
    watch.observe(slot, { childList: true });
    return () => watch.disconnect();
  }, [slot]);
  return (
    <PanelActionsSlot.Provider value={{ el: slot, placement: isBottom ? 'bar' : 'row' }}>
      <div className="h-full flex flex-col">
        {/* px-3 pt-3, matching the block the want panel builds by hand, so the
            name and the close land on the same pixel whichever panel is open.
            That is the whole point of there being one row; putting it a few
            pixels lower here would have undone it. */}
        {!rowEmpty && <div className="shrink-0 px-3 pt-3">
          <PanelIdentityRow
            title={title}
            onClose={onClose}
            subject={subject}
            actions={
              <>
                {!isBottom && actions}
                {/* The slot, empty and zero-width until something fills it. */}
                {!isBottom && <div ref={setSlot} className="flex items-stretch" />}
              </>
            }
          />
        </div>}
        {/* The shell owns the scrolling, so the row above it cannot be scrolled
            away — a way out that leaves the screen is not one. min-h-0 because
            a flex child's floor is its content: without it the body grows past
            the frame instead of scrolling, and takes the row off the top with
            it. Panels that scroll inside themselves (most of them do) simply
            never fill this, and the two never fight: only the inner one has
            anything to move. */}
        <div className="flex-1 min-h-0 overflow-y-auto">{children}</div>
        {isBottom && (
          <div
            // 50px of bar matching the identity row's height, so a button that
            // fills its bar (h-full, as the want form's submit is) is the same
            // size whichever side it landed on — on top of the edge clearance,
            // not including it: counted in, a phone's 34pt left the buttons 16.
            className={classNames('shrink-0 flex items-stretch gap-0 border-t border-gray-200 dark:border-gray-700',
              !actions && !slotFilled && 'hidden')}
            style={{ paddingBottom: barEdge, minHeight: `calc(50px + ${barEdge})` }}
          >
            {/* The slot first and greedy, so a panel that fills it spans the
                bar and a panel that does not still has its own actions pushed
                to the right — where they sit in the top row, and where the
                close they used to sit beside is. */}
            <div ref={setSlot} className="flex items-stretch flex-1 min-w-0" />
            {actions}
          </div>
        )}
      </div>
    </PanelActionsSlot.Provider>
  );
};
