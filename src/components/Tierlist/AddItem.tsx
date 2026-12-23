import { useId, useState } from "react";
import { Button } from "@mui/material";
import { maxItemNameLength } from "../../utils/customLists";
import styles from "./Tierlist.module.css";

interface Props {
  // Adds the item, or says why it can't.
  onAdd: (name: string) => string | undefined;
  // Missing while the board is empty, when there is nothing else to do.
  onClose?: () => void;
}

// Stays open and focused after each item, so several can go in quickly.
export default function AddItem({ onAdd, onClose }: Props) {
  const [name, setName] = useState("");
  const [problem, setProblem] = useState<string>();
  const problemId = useId();
  return (
    <form
      className={styles.addItem}
      data-tier-control=""
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim()) return;
        const refused = onAdd(name.trim());
        setProblem(refused);
        if (!refused) setName("");
      }}
    >
      <div className={styles.trayTools}>
        <input
          autoFocus
          aria-label="Item name"
          placeholder="Item name"
          autoComplete="off"
          enterKeyHint="done"
          maxLength={maxItemNameLength}
          value={name}
          aria-invalid={!!problem}
          aria-describedby={problem ? problemId : undefined}
          onChange={(event) => {
            setName(event.target.value);
            setProblem(undefined);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") onClose?.();
          }}
        />
        <Button type="submit" variant="contained">
          Add
        </Button>
      </div>
      {problem && (
        <p id={problemId} role="alert">
          {problem}
        </p>
      )}
    </form>
  );
}
