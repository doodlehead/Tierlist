import { useState, type CSSProperties } from "react";
import { Box, ButtonBase } from "@mui/material";
import SettingsOutlined from "@mui/icons-material/SettingsOutlined";
import { ReactSortable } from "react-sortablejs";
import type { CharacterDragItem } from "../../utils/common";
import type { BoardTier, TierAction } from "./boardReducer";
import CharacterTile, { type QuickAssignTarget } from "./CharacterTile";
import { characterDragOptions } from "./constants";
import TierLabel from "./TierLabel";
import TierMenu from "./TierMenu";
import styles from "./Tierlist.module.css";

interface Props {
  tier: BoardTier;
  position: number;
  count: number;
  onQuickAssign: (target: QuickAssignTarget) => void;
  onTierChange: (list: CharacterDragItem[]) => void;
  onEdit: (action: TierAction) => void;
  onMove: (offset: number) => void;
}

const Tier = ({
  tier: { name, color, items },
  position,
  count,
  onQuickAssign,
  onTierChange,
  onEdit,
  onMove,
  // The surrounding ReactSortable adds props to each row.
  ...sortableProps
}: Props) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const actionsLabel = `Actions for tier ${name}`;

  return (
    <Box
      {...sortableProps}
      role="group"
      data-ui="tier"
      style={{ "--tier": color } as CSSProperties}
      aria-label={`Tier ${name}`}
      sx={{
        display: "flex",
        backgroundColor: "background.paper",
        border: "1px solid var(--line)",
        borderRadius: "12px",
      }}
    >
      <TierLabel
        name={name}
        color={color}
        position={position}
        count={count}
        onRename={() => onEdit("rename")}
        onMove={onMove}
      />
      <ReactSortable
        list={items}
        setList={(next, sortable) => {
          // ReactSortable also calls setList during construction, before mount.
          if (sortable) onTierChange(next);
        }}
        className={styles.list}
        {...characterDragOptions}
      >
        {items.map((char) => (
          <CharacterTile
            char={char}
            key={char.id}
            onQuickAssign={onQuickAssign}
          />
        ))}
      </ReactSortable>
      <ButtonBase
        data-ui="tier-menu"
        data-tier-control=""
        sx={{
          flex: "0 0 44px",
          color: "var(--hint)",
          borderRadius: "0 5px 5px 0",
          "&:hover, &:focus-visible, &[aria-expanded=true]": {
            backgroundColor: "action.hover",
            color: "primary.main",
          },
        }}
        aria-label={actionsLabel}
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        title="Tier actions"
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        <SettingsOutlined fontSize="small" />
      </ButtonBase>
      <TierMenu
        label={actionsLabel}
        anchor={anchor}
        canMove={count > 1}
        onChoose={(action) => {
          setAnchor(null);
          onEdit(action);
        }}
        onClose={() => setAnchor(null)}
      />
    </Box>
  );
};

export default Tier;
