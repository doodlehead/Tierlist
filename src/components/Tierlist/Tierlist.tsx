import { useState, useRef, useContext } from "react";
import { makeStyles, createStyles } from "@mui/styles";
import { ReactSortable } from "react-sortablejs";
import CharacterTile from "./CharacterTile";
import Tier from "./Tier";
import { DefaultColourOrder, DefaultTiers } from "./constants";
import domtoimage from "dom-to-image";
import {
  Theme,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from "@mui/material";
import { saveAs } from "file-saver";
import { Save, SaveAlt, Restore } from "@mui/icons-material";
import MediaQuery from "react-responsive";
import { CharacterDragItem } from "../../utils/common";
import AppContext from "../../contexts/AppContext";

const useStyles = makeStyles((theme: Theme) =>
  createStyles({
    // root: {
    //   padding: 10,
    //   backgroundColor: "var(--dark-grey)",
    // },
    unrankedList: {
      display: "flex",
      flexWrap: "wrap",
      marginTop: 20,
    },
    button: {
      marginRight: theme.spacing(1),
    },
    buttonGroup: {
      display: "flex",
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
  sorted: CharacterDragItem[][];
  unsorted: CharacterDragItem[];
}

// TODO: make a class that manages the save data?
const store = window.localStorage;

/**
 * Load save data from localStorage if it exists.
 * @param mediaId - the series/anime/manga's ID with the media's prefix
 */
const getSaveData = (mediaId: string): TierData | null => {
  const saveData = store.getItem(`${mediaId}`);
  if (!saveData) {
    return null;
  }
  return JSON.parse(saveData) as TierData;
};

const Tierlist = ({ mediaId, characterData }: TierlistProps) => {
  const classes = useStyles();
  const tierlistEl = useRef<HTMLDivElement>(null);
  const tierData = useRef<TierData>({
    sorted: [],
    unsorted: characterData,
  });
  const [list, setList] = useState<CharacterDragItem[]>(characterData);
  const [hasSavedState, setHasSavedState] = useState<boolean>(
    () => store.getItem(`${mediaId}`) !== null
  );
  const [confirmLoadOpen, setConfirmLoadOpen] = useState<boolean>(false);
  const [loadVersion, setLoadVersion] = useState<number>(0);
  const appContext = useContext(AppContext);

  // Handle "download image"
  const handleExport = (): void => {
    if (tierlistEl.current) {
      domtoimage
        .toBlob(tierlistEl.current)
        .then((blob: Blob) => {
          saveAs(blob, `tierlist-${mediaId}.png`);
        })
        .catch((error) => {
          console.error("Could not generate image", error);
        });
    }
  };

  // Handle save to browser localstorage
  const handleSave = (): void => {
    try {
      tierData.current.unsorted = list; // Update the unsorted list
      store.setItem(`${mediaId}`, JSON.stringify(tierData.current));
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

  // Load saved state from browser localStorage
  const loadSavedState = (): void => {
    try {
      const savedData = getSaveData(mediaId);
      if (!savedData) {
        setHasSavedState(false);
        return;
      }
      tierData.current = {
        sorted: savedData.sorted || [],
        unsorted: savedData.unsorted || [],
      };
      setList(tierData.current.unsorted);
      setLoadVersion((v) => v + 1);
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

  // Handle "Load" button click
  const handleLoadClick = (): void => {
    const isTierlistNonEmpty = tierData.current.sorted.some(
      (tier) => tier && tier.length > 0
    );
    if (isTierlistNonEmpty) {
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

  // Propogate state upwards from Tier
  const handleTierChange = (list: CharacterDragItem[], index: number): void => {
    tierData.current.sorted[index] = list;
  };

  return (
    <div>
      <div className={classes.buttonGroup}>
        <Button
          onClick={handleExport}
          className={classes.button}
          variant="outlined"
        >
          <SaveAlt className={classes.btnIcon} />
          Download <MediaQuery minWidth={768}>image</MediaQuery>
        </Button>
        <Button
          onClick={handleSave}
          className={classes.button}
          variant="outlined"
        >
          <Save className={classes.btnIcon} />
          Save
        </Button>
        {hasSavedState && (
          <Button
            onClick={handleLoadClick}
            className={classes.button}
            variant="outlined"
          >
            <Restore className={classes.btnIcon} />
            Load
          </Button>
        )}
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
            Loading your saved tierlist will replace your current rankings. Are
            you sure you want to continue?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancelLoad}>No</Button>
          <Button onClick={handleConfirmLoad} variant="contained" autoFocus>
            Yes
          </Button>
        </DialogActions>
      </Dialog>
      <div ref={tierlistEl}>
        {DefaultTiers.map((tier, index) => (
          <Tier
            index={index}
            key={`${index}-${loadVersion}`}
            //ref={tierRefs[index]}
            onTierChange={handleTierChange}
            name={tier}
            listItems={tierData.current.sorted[index]}
            group="tierlist"
            labelColour={`var(--tier-${DefaultColourOrder[index]})`}
            style={{ margin: "8px" }}
          />
        ))}
        <ReactSortable
          group="tierlist"
          list={list}
          setList={setList}
          className={classes.unrankedList}
        >
          {list.map((char) => (
            <CharacterTile char={char} key={char.id} />
          ))}
        </ReactSortable>
      </div>
    </div>
  );
};

export default Tierlist;
