import { useState, useRef, useContext } from "react";
import { makeStyles, createStyles } from "@mui/styles";
import { ReactSortable } from "react-sortablejs";
import QuickAssignMenu from "./QuickAssignMenu";
import CharacterTile, { type QuickAssignTarget } from "./CharacterTile";
import Tier, { type TierAction } from "./Tier";
import { characterDragOptions, DefaultTiers, tierColour } from "./constants";
import domtoimage from "dom-to-image";
import {
  Theme,
  TextField,
  MenuItem,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from "@mui/material";
import { saveAs } from "file-saver";
import { Add, Save, SaveAlt, Restore } from "@mui/icons-material";
import MediaQuery from "react-responsive";
import { CharacterDragItem } from "../../utils/common";
import AppContext from "../../contexts/AppContext";

const useStyles = makeStyles((theme: Theme) =>
  createStyles({
    rows: {
      "& > .sortable-ghost": { opacity: 0.35 },
      "& > .sortable-drag": { backgroundColor: "var(--dark-grey)" },
    },
    unrankedList: {
      display: "flex",
      flexWrap: "wrap",
      marginTop: 20,
      "&:empty": { minHeight: 40 },
    },
    buttonGroup: {
      display: "flex",
      flexWrap: "wrap",
      gap: theme.spacing(1),
      marginBottom: theme.spacing(2),
    },
    btnIcon: {
      marginRight: theme.spacing(1),
    },
  })
);

interface TierlistProps {
  mediaId: string;
  characterData: CharacterDragItem[];
}

interface TierData {
  tierNames?: string[]; // Older saves use the default labels in order.
  sorted: CharacterDragItem[][];
  unsorted: CharacterDragItem[];
}

const store = window.localStorage;

/**
 * Load save data from localStorage if it exists.
 * @param mediaId - the series/anime/manga's ID with the media's prefix
 */
const getSaveData = (mediaId: string): TierData | null => {
  const saveData = store.getItem(mediaId);
  if (!saveData) {
    return null;
  }
  return JSON.parse(saveData) as TierData;
};

const Tierlist = ({ mediaId, characterData }: TierlistProps) => {
  const classes = useStyles();
  const tierlistEl = useRef<HTMLDivElement>(null);
  const [tiers, setTiers] = useState(() =>
    DefaultTiers.map((name, id) => ({
      id,
      name,
      items: [] as CharacterDragItem[],
    }))
  );
  const [target, setTarget] = useState<QuickAssignTarget | null>(null);
  const [editor, setEditor] = useState<{
    action: "add" | TierAction;
    index: number | null;
    position: number;
    name: string;
  } | null>(null);
  const [list, setList] = useState<CharacterDragItem[]>(() =>
    characterData.map((character) => ({ ...character }))
  );
  const [hasSavedState, setHasSavedState] = useState<boolean>(
    () => store.getItem(mediaId) !== null
  );
  const [confirmLoadOpen, setConfirmLoadOpen] = useState<boolean>(false);
  const appContext = useContext(AppContext);

  const handleExport = (): void => {
    if (tierlistEl.current) {
      domtoimage
        .toBlob(tierlistEl.current, {
          filter: (node) =>
            !(
              node instanceof Element && node.hasAttribute("data-tier-control")
            ),
        })
        .then((blob: Blob) => {
          saveAs(blob, `tierlist-${mediaId}.png`);
        })
        .catch((error) => {
          console.error("Could not generate image", error);
        });
    }
  };

  const handleSave = (): void => {
    try {
      const data: TierData = {
        tierNames: tiers.map((tier) => tier.name),
        sorted: tiers.map((tier) => tier.items),
        unsorted: list,
      };
      store.setItem(mediaId, JSON.stringify(data));
      setHasSavedState(true);
      appContext.setMessage?.({
        text: "Saved successfully!",
        severity: "success",
      });
    } catch (err) {
      appContext.setMessage?.({
        text: `${err}`,
        severity: "error",
      });
    }
  };

  const loadSavedState = (): void => {
    try {
      const savedData = getSaveData(mediaId);
      if (!savedData) {
        setHasSavedState(false);
        return;
      }
      setTiers(
        (savedData.tierNames ?? DefaultTiers).map((name, id) => ({
          id,
          name,
          items: savedData.sorted[id] ?? [],
        }))
      );
      setList(savedData.unsorted);
      appContext.setMessage?.({
        text: "Loaded saved tierlist!",
        severity: "success",
      });
    } catch (err) {
      appContext.setMessage?.({
        text: `${err}`,
        severity: "error",
      });
    }
  };

  const handleLoadClick = (): void => {
    if (
      tiers.length !== DefaultTiers.length ||
      tiers.some(
        (tier, i) => tier.items.length || tier.name !== DefaultTiers[i]
      )
    ) {
      setConfirmLoadOpen(true);
    } else {
      loadSavedState();
    }
  };

  const handleConfirmLoad = (): void => {
    setConfirmLoadOpen(false);
    loadSavedState();
  };

  const handleCancelLoad = (): void => {
    setConfirmLoadOpen(false);
  };

  const assignCharacter = (destination: number | null) => {
    if (!target) return;
    const { char } = target;
    setTarget(null);
    const update = (items: CharacterDragItem[], id: number | null) => {
      if (id === destination) return [...items, char];
      return items.filter((item) => item !== char);
    };
    setList(update(list, null));
    setTiers(
      tiers.map((tier) => ({
        ...tier,
        items: update(tier.items, tier.id),
      }))
    );
    requestAnimationFrame(() => {
      tierlistEl.current
        ?.querySelector<HTMLElement>(`[data-character-id="${char.id}"]`)
        ?.focus({ preventScroll: true });
    });
  };

  const moveTier = (index: number, position: number) => {
    if (position < 0 || position >= tiers.length) return;
    const next = [...tiers];
    const [tier] = next.splice(index, 1);
    next.splice(position, 0, tier);
    setTiers(next);
  };

  const saveTier = () => {
    if (!editor) return;
    const name = editor.name.trim();
    if (!name) return;
    const next = [...tiers];
    const tier =
      editor.index === null
        ? { id: Math.max(-1, ...tiers.map((row) => row.id)) + 1, items: [] }
        : next.splice(editor.index, 1)[0];
    next.splice(editor.position, 0, { ...tier, name });
    setTiers(next);
    setEditor(null);
  };

  const otherTiers = tiers.filter((_, i) => i !== editor?.index);

  const removeTier = () => {
    if (editor?.index == null) return;
    setList([...list, ...tiers[editor.index].items]);
    setTiers(tiers.filter((_, i) => i !== editor.index));
    setEditor(null);
  };

  return (
    <div>
      <div className={classes.buttonGroup}>
        <Button onClick={handleExport} variant="outlined">
          <SaveAlt className={classes.btnIcon} />
          Download <MediaQuery minWidth={768}>image</MediaQuery>
        </Button>
        <Button onClick={handleSave} variant="outlined">
          <Save className={classes.btnIcon} />
          Save
        </Button>
        {hasSavedState && (
          <Button onClick={handleLoadClick} variant="outlined">
            <Restore className={classes.btnIcon} />
            Load
          </Button>
        )}
        <Button
          variant="outlined"
          startIcon={<Add />}
          onClick={() =>
            setEditor({
              action: "add",
              index: null,
              position: tiers.length,
              name: "",
            })
          }
        >
          Add tier
        </Button>
      </div>
      <Dialog
        open={confirmLoadOpen}
        onClose={handleCancelLoad}
        aria-labelledby="load-confirm-dialog-title"
        aria-describedby="load-confirm-dialog-description"
      >
        <DialogTitle id="load-confirm-dialog-title">
          Load saved tierlist?
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="load-confirm-dialog-description">
            Loading your saved tierlist will replace your current tiers and
            rankings. Are you sure you want to continue?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancelLoad}>No</Button>
          <Button onClick={handleConfirmLoad} variant="contained" autoFocus>
            Yes
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={!!editor}
        onClose={() => setEditor(null)}
        fullWidth
        maxWidth="xs"
        aria-labelledby="tier-title"
      >
        {editor && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              saveTier();
            }}
          >
            <DialogTitle id="tier-title" sx={{ overflowWrap: "anywhere" }}>
              {editor.action === "add" && "Add tier"}
              {editor.action === "rename" && "Rename tier"}
              {editor.action === "move" && `Move tier “${editor.name}”`}
              {editor.action === "delete" && `Delete tier “${editor.name}”?`}
            </DialogTitle>
            <DialogContent>
              {(editor.action === "add" || editor.action === "rename") && (
                <TextField
                  autoFocus
                  fullWidth
                  margin="dense"
                  label="Tier name"
                  value={editor.name}
                  onFocus={(event) => event.target.select()}
                  onChange={(event) =>
                    setEditor({ ...editor, name: event.target.value })
                  }
                />
              )}
              {(editor.action === "add" || editor.action === "move") &&
                otherTiers.length > 0 && (
                  <TextField
                    select
                    autoFocus={editor.action === "move"}
                    fullWidth
                    margin="normal"
                    label="Position"
                    value={editor.position}
                    onChange={(event) =>
                      setEditor({
                        ...editor,
                        position: Number(event.target.value),
                      })
                    }
                  >
                    <MenuItem value={0}>At the top</MenuItem>
                    {otherTiers.map((tier, i) => (
                      <MenuItem key={tier.id} value={i + 1}>
                        {i + 1 === otherTiers.length
                          ? "At the bottom"
                          : `Below ${tier.name}`}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              {editor.action === "delete" && editor.index !== null && (
                <DialogContentText>
                  {tiers[editor.index].items.length
                    ? "The characters in this tier will return to the unranked list."
                    : "This empty tier will be removed from your list."}
                </DialogContentText>
              )}
            </DialogContent>
            <DialogActions>
              <Button
                onClick={() => setEditor(null)}
                autoFocus={editor.action === "delete"}
              >
                Cancel
              </Button>
              {editor.action === "delete" ? (
                <Button color="error" variant="contained" onClick={removeTier}>
                  Delete tier
                </Button>
              ) : (
                <Button
                  type="submit"
                  variant="contained"
                  disabled={
                    !editor.name.trim() ||
                    (editor.action === "move" &&
                      editor.position === editor.index)
                  }
                >
                  {
                    { add: "Add", rename: "Rename", move: "Move" }[
                      editor.action
                    ]
                  }
                </Button>
              )}
            </DialogActions>
          </form>
        )}
      </Dialog>
      {target && (
        <QuickAssignMenu
          target={target}
          tiers={tiers}
          onAssign={assignCharacter}
          onClose={() => setTarget(null)}
        />
      )}
      <div ref={tierlistEl}>
        <ReactSortable
          className={classes.rows}
          list={tiers}
          setList={(rows, sortable) => {
            if (sortable) setTiers(rows);
          }}
          handle="[data-tier-handle]"
          group="tier-rows"
          direction="vertical"
          animation={160}
          fallbackOnBody
          fallbackTolerance={4}
        >
          {tiers.map((tier, index) => (
            <Tier
              key={tier.id}
              onEdit={(action) =>
                setEditor({ action, index, position: index, name: tier.name })
              }
              position={index + 1}
              count={tiers.length}
              onMove={(offset) => moveTier(index, index + offset)}
              onTierChange={(items) =>
                setTiers((current) =>
                  current.map((row) =>
                    row.id === tier.id ? { ...row, items } : row
                  )
                )
              }
              name={tier.name}
              listItems={tier.items}
              labelColour={tierColour(index)}
              onQuickAssign={setTarget}
            />
          ))}
        </ReactSortable>
        <ReactSortable
          id="unranked"
          {...characterDragOptions}
          list={list}
          setList={(items, sortable) => {
            if (sortable) setList(items);
          }}
          className={classes.unrankedList}
        >
          {list.map((char) => (
            <CharacterTile
              char={char}
              key={char.id}
              onQuickAssign={setTarget}
            />
          ))}
        </ReactSortable>
      </div>
    </div>
  );
};

export default Tierlist;
