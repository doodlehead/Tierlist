import { useEffect, useId, useState, type CSSProperties } from "react";
import {
  Button,
  Drawer,
  IconButton,
  Popover,
  useMediaQuery,
} from "@mui/material";
import Close from "@mui/icons-material/Close";
import {
  countOption,
  matchesTraits,
  toggleOption,
  type FilterGroup,
  type FilterOption,
  type Selection,
  type Traits,
} from "../../utils/rosterFilters";
import styles from "./RosterFilters.module.css";

// More choices than this read better as a menu than as buttons.
const menuLength = 20;

export interface FilterProps {
  groups: FilterGroup[];
  selection: Selection;
  // Everyone in the tray whose name matches the search.
  characters: (Traits | undefined)[];
  onChange: (selection: Selection) => void;
}

// Phones only have room for the row that people switch between most.
const useQuickRows = () => (useMediaQuery("(max-width: 850px)") ? [1] : [1, 2]);

const nameOf = ({ value, label }: FilterOption) => label ?? value;

function Mark({ option }: { option: FilterOption }) {
  const { icon, ground, colored, zoom } = option;
  const [broken, setBroken] = useState(false);
  if (!icon || broken) return null;
  return (
    <span
      data-ui="mark"
      className={styles.mark}
      data-colored={colored}
      data-ground={ground && ""}
      style={{ background: ground }}
    >
      <img
        src={icon}
        alt=""
        draggable={false}
        style={{ scale: zoom }}
        onError={() => setBroken(true)}
      />
    </span>
  );
}

// More options than this take a second line of the same width.
const lineLength = 9;

// Short labels fit equal columns, like icons do. More than three have to be
// shorter for that.
const needsWords = (options: FilterOption[]) =>
  options.some(
    (option) =>
      !option.icon &&
      (option.short ?? nameOf(option)).length > (options.length > 3 ? 2 : 3),
  );

// The choices people switch between most, as the game's own symbols.
export function QuickFilters({
  groups,
  selection,
  characters,
  onChange,
}: FilterProps) {
  const rows = useQuickRows();
  return rows.map((row) => (
    <div
      key={row}
      data-ui="toggles"
      className={styles.quick}
      data-tier-control=""
    >
      {groups
        .filter(({ quick }) => quick === row)
        .map(({ key, label, options }) => {
          const { length } = options;
          const columns = length > lineLength ? Math.ceil(length / 2) : length;
          return (
            <div
              key={key}
              role="group"
              aria-label={label}
              style={{ "--columns": columns } as CSSProperties}
              data-words={needsWords(options)}
            >
              {options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-label={nameOf(option)}
                  title={nameOf(option)}
                  aria-pressed={!!selection[key]?.includes(option.value)}
                  data-none={
                    !countOption(
                      characters,
                      groups,
                      selection,
                      key,
                      option.value,
                    )
                  }
                  onClick={() =>
                    onChange(toggleOption(selection, groups, key, option.value))
                  }
                >
                  <Mark option={option} />
                  {/* Stands in for an icon that is missing or fails. */}
                  <span>{option.short ?? nameOf(option)}</span>
                </button>
              ))}
            </div>
          );
        })}
    </div>
  ));
}

// Choices made in the panel stay in view once it closes.
export function AppliedFilters({
  groups,
  selection,
  clearable,
  onChange,
}: FilterProps & { clearable: boolean }) {
  const rows = useQuickRows();
  const applied = groups
    .filter(({ quick }) => !quick || !rows.includes(quick))
    .flatMap(({ key, options }) =>
      options
        .filter(({ value }) => selection[key]?.includes(value))
        .map((option) => ({ key, option })),
    );
  if (!applied.length) return null;
  return (
    <div data-ui="chips" className={styles.applied} data-tier-control="">
      {applied.map(({ key, option }) => (
        <button
          key={`${key} ${option.value}`}
          type="button"
          aria-label={`Remove ${nameOf(option)}`}
          onClick={() =>
            onChange(toggleOption(selection, groups, key, option.value))
          }
        >
          {nameOf(option)}
          <Close />
        </button>
      ))}
      {clearable && (
        <button
          type="button"
          className={styles.clear}
          onClick={() => onChange({})}
        >
          Clear all
        </button>
      )}
    </div>
  );
}

function Group({
  group,
  groups,
  selection,
  characters,
  onChange,
}: FilterProps & { group: FilterGroup }) {
  const id = useId();
  const { key, label, parent } = group;
  const chosen = selection[key] ?? [];
  const within = parent && (selection[parent] ?? []);
  const options = within
    ? group.options.filter((option) =>
        option.within ? within.includes(option.within) : within.length,
      )
    : group.options;
  const count = ({ value }: FilterOption) =>
    countOption(characters, groups, selection, key, value);
  const toggle = (value: string) =>
    onChange(toggleOption(selection, groups, key, value));

  if (!options.length) return null;
  return (
    <section className={styles.group}>
      <h3 id={id}>{label}</h3>
      {options.length > menuLength && !parent ? (
        <select
          aria-labelledby={id}
          value={chosen[0] ?? ""}
          onChange={({ target }) =>
            onChange({
              ...selection,
              [key]: target.value ? [target.value] : [],
            })
          }
        >
          <option value="">Any</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {nameOf(option)} ({count(option)})
            </option>
          ))}
        </select>
      ) : (
        <div
          role="group"
          aria-labelledby={id}
          data-ui="options"
          className={styles.options}
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={chosen.includes(option.value)}
              data-none={!count(option)}
              onClick={() => toggle(option.value)}
            >
              <Mark option={option} />
              {nameOf(option)} <small>{count(option)}</small>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

// Opens beside the tray, or below it on a phone, so the tray shows each choice
// as it is made.
export function FilterPanel({
  tray,
  onClose,
  ...props
}: FilterProps & {
  tray: HTMLElement;
  onClose: () => void;
}) {
  const titleId = useId();
  const { groups, selection, characters, onChange } = props;
  const narrow = useMediaQuery("(max-width: 850px), (max-height: 500px)");
  const short = useMediaQuery("(max-height: 500px)");
  // Leaves the first portraits in view above the panel.
  useEffect(() => {
    if (narrow && !short) tray.scrollIntoView({ block: "start" });
  }, [tray, narrow, short]);
  const shown = characters.filter((traits) =>
    matchesTraits(traits, groups, selection),
  ).length;
  const active = groups.some(({ key }) => selection[key]?.length);
  const paper = {
    role: "dialog",
    "aria-modal": true,
    "aria-labelledby": titleId,
  };
  const content = (
    <>
      <header className={styles.header}>
        <h2 id={titleId}>Filters</h2>
        <IconButton aria-label="Close" title="Close" onClick={onClose}>
          <Close />
        </IconButton>
      </header>
      <div className={styles.groups}>
        {groups.map((group) => (
          <Group key={group.key} group={group} {...props} />
        ))}
      </div>
      <footer data-ui="filter-footer" className={styles.footer}>
        {/* Disabling it on click would drop keyboard focus. */}
        <Button aria-disabled={!active} onClick={() => onChange({})}>
          Clear all
        </Button>
        <Button variant="contained" disabled={!shown} onClick={onClose}>
          <span aria-live="polite">
            {shown
              ? `Show ${shown} ${shown === 1 ? "character" : "characters"}`
              : "No one matches"}
          </span>
        </Button>
      </footer>
    </>
  );
  if (narrow)
    return (
      <Drawer
        open
        anchor={short ? "left" : "bottom"}
        className={`${styles.panel} ${short ? styles.side : styles.sheet}`}
        slotProps={{ paper }}
        onClose={onClose}
      >
        {content}
      </Drawer>
    );
  return (
    <Popover
      open
      anchorEl={tray}
      className={`${styles.panel} ${styles.beside}`}
      anchorOrigin={{ vertical: "top", horizontal: -12 }}
      transformOrigin={{ vertical: "top", horizontal: "right" }}
      slotProps={{ paper }}
      onClose={onClose}
    >
      {content}
    </Popover>
  );
}
