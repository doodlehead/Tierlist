import {
  use,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type Ref,
} from "react";
import { ReactSortable } from "react-sortablejs";
import { describeBoard, track } from "../../analytics/analytics";
import {
  boardReducer,
  createBoard,
  findCharacterTier,
  sameRanking,
  type Board,
} from "./boardReducer";
import BoardToolbar, { type BoardControls } from "./BoardToolbar";
import type { QuickAssignTarget } from "./CharacterTile";
import { clearDraft, loadDraft, saveDraft } from "../../saves/drafts";
import type { Ranking } from "../../saves/storage";
import type { CharacterDragItem } from "../../utils/common";
import MessageContext from "../../contexts/MessageContext";
import {
  listKinds,
  maxItems,
  parseCustomId,
  sameName,
} from "../../utils/customLists";
import { findPictures, type PictureChoice } from "../../utils/wikipedia";
import ItemEditor from "./ItemEditor";
import PicturePicker from "./PicturePicker";
import QuickAssignMenu, { type ItemMenuAction } from "./QuickAssignMenu";
import Tier from "./Tier";
import TierEditor, { type EditorTarget } from "./TierEditor";
import TrayResizeHandle from "./TrayResizeHandle";
import UnrankedTray from "./UnrankedTray";
import { CardContext, useRoster } from "./useRoster";
import { useCardDetails } from "./useCardDetails";
import { gameStyleOnItsWay } from "../../gameStyles/gameStyle";
import { gachaGameId, useGameStyle } from "../../gameStyles/useGameStyle";
import Flourishes from "../../gameStyles/Flourishes";
import styles from "./Tierlist.module.css";

interface TierlistProps {
  ranking: Ranking;
  // The cover or collection that grows into the tray.
  pick?: string;
  onDirty: (dirty: boolean) => void;
  // The board was saved, or its save was opened.
  onSynced: (board: Board) => void;
  // Someone is trying to leave with unsaved changes.
  askToLeave: boolean;
  onLeave: () => void;
  onStay: () => void;
  // The save is still there. The saved lists panel can delete it.
  saved: boolean;
  controls: Ref<BoardControls>;
  onFirstSave: (button: HTMLElement, tiers: Board["tiers"]) => void;
}

// How the toolbar should treat a save that already exists for this title.
function boardEntry({ initial, anime }: Ranking) {
  if (!Array.isArray(initial)) return "resumed";
  // Anime collections offer the save before the board opens.
  return anime ? "fresh" : "prompt";
}

const Tierlist = ({
  ranking,
  pick,
  onDirty,
  onSynced,
  askToLeave,
  onLeave,
  onStay,
  saved,
  controls,
  onFirstSave,
}: TierlistProps) => {
  const { title, mediaId, info, initial, anime } = ranking;
  const custom = !!parseCustomId(mediaId);
  const styleOnItsWay = gameStyleOnItsWay(gachaGameId(mediaId));
  if (styleOnItsWay) use(styleOnItsWay);
  const roster = useRoster(mediaId);
  const gameStyle = useGameStyle(mediaId);
  const cardDetails = useCardDetails(roster, gameStyle);
  const showMessage = useContext(MessageContext);
  const tierlistEl = useRef<HTMLDivElement>(null);
  // The reducer owns rankings. Open menus and dialogs are local UI state.
  // Unsaved work from an earlier visit wins over what was asked for.
  const [start] = useState(() => {
    const board = Array.isArray(initial)
      ? createBoard(initial, anime)
      : initial;
    const draft = loadDraft(mediaId);
    return draft && !sameRanking(draft, board, custom)
      ? { board, draft }
      : { board };
  });
  const [board, dispatch] = useReducer(
    boardReducer,
    start.draft ?? start.board,
  );
  const heading = useRef<HTMLHeadingElement>(null);

  // Effects wait for the opening transition. Layout effects run as it starts.
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  const [baseline, setBaseline] = useState(start.board);
  const dirty = !sameRanking(board, baseline, custom);
  useEffect(() => {
    if (dirty) saveDraft(mediaId, board);
    else clearDraft(mediaId);
  }, [dirty, mediaId, board]);
  useEffect(() => {
    onDirty(dirty);
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, onDirty]);

  const ranked = board.tiers.some((tier) => tier.items.length > 0);
  // A board that opens with a ranking was started on an earlier visit.
  const started = useRef(ranked);
  useEffect(() => {
    if (!ranked || started.current) return;
    started.current = true;
    track("ranking_started", describeBoard(mediaId, title));
  }, [ranked, mediaId, title]);

  const [target, setTarget] = useState<QuickAssignTarget | null>(null);
  const [editor, setEditor] = useState<EditorTarget | null>(null);
  const [renaming, setRenaming] = useState<CharacterDragItem | null>(null);
  const [picturing, setPicturing] = useState<{
    // As it was when the picker opened, for Undo.
    item: CharacterDragItem;
    tile: HTMLElement;
    choice?: PictureChoice;
  } | null>(null);
  // Items whose picture someone chose. A slow lookup must not replace it.
  const chosen = useRef(new Set<number>());
  const items = [
    ...board.tiers.flatMap((tier) => tier.items),
    ...board.unranked,
  ];

  // Read out once a character lands somewhere from the menu.
  const [placement, setPlacement] = useState("");

  // The closest character left in the tray, in the order on screen.
  const neighborInTray = (id: number) => {
    const tiles = [
      ...(tierlistEl.current?.querySelectorAll<HTMLElement>(
        "#unranked [data-character-id]",
      ) ?? []),
    ];
    const index = tiles.findIndex(
      (tile) => tile.dataset.characterId === String(id),
    );
    if (index < 0) return undefined;
    const nearby = [
      ...tiles.slice(index + 1),
      ...tiles.slice(0, index).reverse(),
    ];
    // Ranking the last match clears a name filter, which brings back the rest.
    return (nearby.find((tile) => !tile.hidden) ?? nearby[0])?.dataset
      .characterId;
  };

  const findTile = (id?: number | string) =>
    tierlistEl.current?.querySelector<HTMLElement>(
      `[data-character-id="${id}"]`,
    );
  const focusTile = (id?: number | string, options?: FocusOptions) =>
    requestAnimationFrame(() => findTile(id)?.focus(options));

  const addItem = (name: string) => {
    if (items.some((item) => sameName(item.name, name)))
      return "That’s already on this board.";
    if (items.length >= maxItems)
      return `A list can hold up to ${maxItems} items.`;
    const id = Date.now();
    dispatch({ type: "addItem", item: { id, name } });
    setPlacement(`${name} added`);
    // A list of ideas stays as text. A short one may just be getting started.
    if (items.length > 5 && !items.some(({ imageUrl }) => imageUrl)) return;
    findPictures([name], listKinds(items)).then(
      (pictures) => {
        const picture = pictures.get(name);
        if (picture && !chosen.current.has(id))
          dispatch({ type: "changeItem", id, changes: picture });
      },
      // It keeps showing its name.
      () => {},
    );
  };

  // Undo only works while this board is open.
  const undoOffered = useRef(false);
  const withdrawUndo = useCallback(() => {
    if (undoOffered.current) showMessage({ text: "", severity: "success" });
    undoOffered.current = false;
  }, [showMessage]);
  useEffect(() => withdrawUndo, [withdrawUndo]);
  const offerUndo = (text: string, undo: () => void) => {
    undoOffered.current = true;
    showMessage({
      text,
      severity: "success",
      action: {
        label: "Undo",
        onClick: () => {
          undoOffered.current = false;
          undo();
        },
      },
    });
  };

  const editItem = (action: ItemMenuAction) => {
    if (!target) return;
    const { char } = target;
    setTarget(null);
    if (action === "rename") return setRenaming(char);
    if (action === "choosePicture") {
      const tile = findTile(char.id);
      // The message would cover the picker on a phone.
      withdrawUndo();
      if (tile) setPicturing({ item: char, tile });
      return;
    }
    if (action === "removePicture") {
      const changes = { imageUrl: undefined, article: undefined };
      dispatch({ type: "changeItem", id: char.id, changes });
      return focusTile(char.id);
    }
    const tier = findCharacterTier(board.tiers, char.id);
    const row = tier?.items ?? board.unranked;
    const index = row.findIndex(({ id }) => id === char.id);
    dispatch({ type: "removeItem", id: char.id });
    focusTile((row[index + 1] ?? row[index - 1])?.id);
    offerUndo(`Removed “${char.name}”`, () => {
      dispatch({
        type: "restoreItem",
        item: row[index],
        tierId: tier?.id ?? null,
        index,
      });
      focusTile(char.id);
    });
  };

  const choosePicture = (choice: PictureChoice) => {
    if (!picturing) return;
    const { id } = picturing.item;
    const { article, imageUrl } = choice;
    chosen.current.add(id);
    dispatch({ type: "changeItem", id, changes: { article, imageUrl } });
    setPicturing({ ...picturing, choice });
  };

  const closePicker = () => {
    if (!picturing) return;
    const { item, choice } = picturing;
    const { id, name, article, imageUrl } = item;
    setPicturing(null);
    // The picker scrolls the board back by itself.
    focusTile(id, { preventScroll: true });
    if (!choice || choice.imageUrl === imageUrl) return;
    offerUndo(
      imageUrl
        ? `Changed the picture for “${name}”`
        : `Added a picture to “${name}”`,
      () => {
        const changes = { article, imageUrl };
        dispatch({ type: "changeItem", id, changes });
        focusTile(id);
      },
    );
  };

  const assignCharacter = (tierId: number | null) => {
    if (!target) return;
    const { char } = target;
    const nextId = tierId === null ? undefined : neighborInTray(char.id);
    dispatch({ type: "assign", characterId: char.id, tierId });
    setTarget(null);
    const name = board.tiers.find(({ id }) => id === tierId)?.name;
    setPlacement(
      name ? `${char.name} placed in ${name}` : `${char.name} unranked`,
    );
    // Ranking from the tray moves on to the next character. Otherwise focus
    // follows this one. Its tile remounts, so look for it after the render.
    // Other filters stay on, and can leave nobody else to move on to.
    requestAnimationFrame(() => {
      const next = findTile(nextId ?? char.id);
      (next?.hidden ? findTile(char.id) : next)?.focus();
    });
  };

  return (
    <CardContext value={cardDetails}>
      <p role="status" className="srOnly">
        {placement}
      </p>
      <div
        ref={tierlistEl}
        data-ui="board"
        className={styles.board}
        data-anime={anime}
        data-custom={custom}
      >
        <div data-ui="heading" className={styles.heading}>
          <h1 tabIndex={-1} ref={heading}>
            {title}
          </h1>
          <BoardToolbar
            entry={boardEntry(ranking)}
            draftRestored={!!start.draft}
            dirty={dirty}
            title={title}
            mediaId={mediaId}
            info={info}
            board={board}
            boardRef={tierlistEl}
            onAdd={() => setEditor({ action: "add" })}
            onSynced={(next) => {
              setBaseline(next);
              if (next !== board) {
                started.current = true;
                dispatch({ type: "load", board: next });
              }
              onSynced(next);
            }}
            onDiscard={() => dispatch({ type: "load", board: baseline })}
            onSettled={() =>
              requestAnimationFrame(() =>
                heading.current?.focus({ preventScroll: true }),
              )
            }
            askToLeave={askToLeave}
            onLeave={onLeave}
            onStay={onStay}
            saved={saved}
            controls={controls}
            onFirstSave={(button) => onFirstSave(button, board.tiers)}
          />
        </div>
        {editor && (
          <TierEditor
            editor={editor}
            tiers={board.tiers}
            onSubmit={(edit) => {
              dispatch(edit);
              setEditor(null);
            }}
            onClose={() => setEditor(null)}
          />
        )}
        {target && (
          <QuickAssignMenu
            target={target}
            tiers={board.tiers}
            onAssign={assignCharacter}
            onClose={() => setTarget(null)}
            onEdit={custom ? editItem : undefined}
          />
        )}
        {renaming && (
          <ItemEditor
            item={renaming}
            items={items}
            onRename={(name) => {
              const { id } = renaming;
              dispatch({ type: "changeItem", id, changes: { name } });
              setRenaming(null);
            }}
            onClose={() => setRenaming(null)}
          />
        )}
        {picturing && (
          <PicturePicker
            item={picturing.item}
            tile={picturing.tile}
            choice={picturing.choice}
            listTitle={title}
            onChoose={choosePicture}
            onClose={closePicker}
          />
        )}
        <div className={styles.workspace}>
          <TrayResizeHandle />
          <UnrankedTray
            items={board.unranked}
            anime={anime}
            mediaId={mediaId}
            roster={roster}
            total={items.length}
            pick={pick}
            onChange={(items) =>
              dispatch({ type: "sortCharacters", tierId: null, items })
            }
            onQuickAssign={setTarget}
            onAddItem={custom ? addItem : undefined}
          />
          <ReactSortable
            className={styles.rows}
            list={board.tiers}
            setList={(rows, sortable) => {
              if (sortable) dispatch({ type: "sortTiers", tiers: rows });
            }}
            handle="[data-tier-handle]"
            group="tier-rows"
            direction="vertical"
            animation={160}
            fallbackOnBody
            fallbackTolerance={4}
          >
            {board.tiers.map((tier, index) => (
              <Tier
                key={tier.id}
                tier={tier}
                onEdit={(action) => setEditor({ action, tier })}
                position={index + 1}
                count={board.tiers.length}
                onMove={(offset) =>
                  dispatch({
                    type: "move",
                    id: tier.id,
                    position: index + offset,
                  })
                }
                onTierChange={(items) =>
                  dispatch({ type: "sortCharacters", tierId: tier.id, items })
                }
                onQuickAssign={setTarget}
              />
            ))}
          </ReactSortable>
        </div>
      </div>
      {gameStyle && (
        <Flourishes
          style={gameStyle}
          board={tierlistEl}
          tiers={board.tiers}
          details={cardDetails}
        />
      )}
    </CardContext>
  );
};

export default Tierlist;
