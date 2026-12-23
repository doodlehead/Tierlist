// What a gacha roster knows about a character, such as an element. A list means
// the character counts as each of them.
export type Traits = Partial<Record<string, string | number | string[]>>;

export interface FilterOption {
  // As the roster writes it.
  value: string;
  label?: string;
  // Stands in for the icon in the tray.
  short?: string;
  // The stylesheet matches it to the theme, unless its colors matter.
  icon?: string;
  colored?: boolean;
  // A background for the icon, where the game needs one to tell it apart.
  ground?: string;
  // Enlarges an icon that has a wide margin of its own.
  zoom?: number;
  // The parent group's value that it belongs to.
  within?: string;
}

export interface FilterGroup {
  key: string;
  // The trait it filters by, if that isn't its key. Its values are then several
  // words, such as "Buster AoE", and each group that shares it reads one.
  trait?: string;
  label: string;
  options: FilterOption[];
  // The row it takes in the tray, where people can reach it without the panel.
  // Phones only have room for the first.
  quick?: 1 | 2;
  // Characters need every choice rather than any of them.
  all?: true;
  // Its options appear once this other group has a choice.
  parent?: string;
}

export interface RosterSort {
  label: string;
  // Traits in order of importance. A minus sign puts the highest first, and
  // "index" is the roster's own order.
  by: string[];
}

export interface RosterControls {
  groups: FilterGroup[];
  sorts: RosterSort[];
}

export type Selection = Partial<Record<string, string[]>>;

const valuesOf = (traits: Traits | undefined, key: string) =>
  [traits?.[key] ?? []].flat().map(String);

const wordsOf = ({ trait }: FilterGroup, value: string) =>
  trait ? value.split(" ") : [value];

// Choosing a branch of one class says nothing about the other chosen classes.
const outsideChoice = (
  traits: Traits | undefined,
  { key, parent, options }: FilterGroup,
  selection: Selection,
) =>
  !!parent &&
  valuesOf(traits, parent).some(
    (value) =>
      selection[parent]?.includes(value) &&
      !options.some(
        (option) =>
          option.within === value && selection[key]?.includes(option.value),
      ),
  );

export function matchesTraits(
  traits: Traits | undefined,
  groups: FilterGroup[],
  selection: Selection,
) {
  const active = groups.filter(({ key }) => selection[key]?.length);
  return active.every((group) => {
    const { key, trait = key } = group;
    if (outsideChoice(traits, group, selection)) return true;
    if (group.all) {
      const values = valuesOf(traits, trait);
      return !!selection[key]?.every((value) => values.includes(value));
    }
    // Someone with two attacks needs one that fits every choice about attacks.
    const sharing = active.filter(
      (other) => (other.trait ?? other.key) === trait,
    );
    return valuesOf(traits, trait).some((value) =>
      sharing.every((other) =>
        wordsOf(other, value).some((word) =>
          selection[other.key]?.includes(word),
        ),
      ),
    );
  });
}

// A refresh can bring a value that the app doesn't list yet, such as a new
// element. It goes last, and values that nobody has are left out.
export function availableGroups(
  groups: FilterGroup[],
  roster: Traits[],
): FilterGroup[] {
  return groups.flatMap((group) => {
    const { key, trait = key } = group;
    const found = new Set(roster.flatMap((traits) => valuesOf(traits, trait)));
    const listed = trait === key;
    const options = group.options.filter(({ value }) =>
      listed ? found.delete(value) : true,
    );
    if (listed) options.push(...[...found].map((value) => ({ value })));
    // A lone option is only useful if it was meant as a switch.
    const useful = options.length > 1 || group.options.length === 1;
    return useful && options.length ? { ...group, options } : [];
  });
}

// How many characters each option would show, given the other choices.
export function countOption(
  everyone: (Traits | undefined)[],
  groups: FilterGroup[],
  selection: Selection,
  key: string,
  value: string,
) {
  const all = groups.find((group) => group.key === key)?.all;
  const next = {
    ...selection,
    [key]: all ? [...(selection[key] ?? []), value] : [value],
  };
  return everyone.filter((traits) => matchesTraits(traits, groups, next))
    .length;
}

export function toggleOption(
  selection: Selection,
  groups: FilterGroup[],
  key: string,
  value: string,
): Selection {
  const old = selection[key] ?? [];
  const chosen = old.includes(value)
    ? old.filter((item) => item !== value)
    : [...old, value];
  const next = { ...selection, [key]: chosen };
  // A choice within an option goes with it.
  for (const { key: child, parent, options } of groups)
    if (parent === key)
      next[child] = next[child]?.filter((item) => {
        const within = options.find((option) => option.value === item)?.within;
        return !within || chosen.includes(within);
      });
  return next;
}

export function compareTraits(
  { by }: RosterSort,
  groups: FilterGroup[],
  roster: Map<number, { index: number; traits?: Traits }>,
) {
  const keys = by.map((name) => {
    const key = name.replace(/^-/, "");
    const options = groups.find((group) => group.key === key)?.options;
    // Groups sort in the order the game lists them.
    const rank = options && new Map(options.map(({ value }, i) => [value, i]));
    const read = (id: number) => {
      const item = roster.get(id);
      if (key === "index") return item?.index;
      const value = item?.traits?.[key];
      // Characters are too new for a date before a source has caught up.
      if (key === "released") return Number(value ?? Infinity);
      if (typeof value === "number") return value;
      return rank?.get(String([value].flat()[0]));
    };
    return { read, direction: name === key ? 1 : -1 };
  });
  return (a: { id: number }, b: { id: number }) => {
    for (const { read, direction } of keys) {
      const [x, y] = [read(a.id), read(b.id)];
      if (x === y) continue;
      // Anyone without a value goes last either way.
      if (x === undefined) return 1;
      if (y === undefined) return -1;
      return (x - y) * direction;
    }
    return 0;
  };
}
