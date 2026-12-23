import type {
  FilterGroup,
  FilterOption,
  RosterControls,
} from "./rosterFilters";

// What players of each game filter and sort by, in the game's own words and
// order. `pnpm rosters` fills in the traits that these read.

type Icons = (value: string) => string | undefined;

const plain = (values: string[]): FilterOption[] =>
  values.map((value) => ({ value }));

const withIcons = (values: string[], icon: Icons): FilterOption[] =>
  values.map((value) => ({ value, icon: icon(value) }));

// Elements are known by their colors, which are too pale for a light page.
const inColor = (values: string[], icon: Icons): FilterOption[] =>
  values.map((value) => ({
    value,
    icon: icon(value),
    colored: true,
    ground: "var(--symbol-ground, #103d3c)",
  }));

const stars = (from: number, to: number): FilterOption[] =>
  Array.from({ length: from - to + 1 }, (_, index) => {
    const value = String(from - index);
    return { value, label: `${value}★` };
  });

const rarity = (from: number, to: number): FilterGroup => ({
  key: "rarity",
  label: "Rarity",
  options: stars(from, to),
});

const newest = { label: "Newest", by: ["-index"] };

const genshinElements: Record<string, string> = {
  Pyro: "Fire",
  Hydro: "Water",
  Anemo: "Wind",
  Electro: "Electric",
  Dendro: "Grass",
  Cryo: "Ice",
  Geo: "Rock",
};

export const genshinImpact: RosterControls = {
  groups: [
    {
      key: "element",
      label: "Element",
      quick: 1,
      options: inColor(
        Object.keys(genshinElements),
        (value) =>
          `https://gi.yatta.moe/assets/UI/UI_Buff_Element_${genshinElements[value]}.png`,
      ),
    },
    { ...rarity(5, 4), quick: 1 },
    {
      key: "role",
      label: "Suggested role",
      quick: 2,
      options: [
        { value: "On-Field DPS", short: "On-field" },
        { value: "Off-Field DPS", short: "Off-field" },
        { value: "Support" },
        { value: "Survivability", short: "Survival" },
      ],
    },
    {
      key: "weapon",
      label: "Weapon",
      options: withIcons(
        ["Sword", "Claymore", "Polearm", "Catalyst", "Bow"],
        (value) =>
          `https://gi.yatta.moe/assets/UI/UI_GachaTypeIcon_${value.replace("arm", "")}.png`,
      ),
    },
    {
      key: "region",
      label: "Region",
      options: plain([
        "Mondstadt",
        "Liyue",
        "Inazuma",
        "Sumeru",
        "Fontaine",
        "Natlan",
        "Nod-Krai",
        "Snezhnaya",
        "Other",
      ]),
    },
    {
      key: "party",
      label: "Party enhancement",
      options: plain(["Moonsign", "Hexerei"]),
    },
    {
      key: "banner",
      label: "5★ banner",
      options: plain(["Limited", "Standard"]),
    },
  ],
  sorts: [
    newest,
    { label: "Rarity", by: ["-rarity", "-index"] },
    { label: "Element", by: ["element", "-rarity", "-index"] },
    { label: "Weapon", by: ["weapon", "-rarity", "-index"] },
  ],
};

const starRailPaths: Record<string, string> = {
  Destruction: "Warrior",
  "The Hunt": "Rogue",
  Erudition: "Mage",
  Harmony: "Shaman",
  Nihility: "Warlock",
  Preservation: "Knight",
  Abundance: "Priest",
  Remembrance: "Memory",
  Elation: "Elation",
};

export const honkaiStarRail: RosterControls = {
  groups: [
    {
      key: "path",
      label: "Path",
      quick: 1,
      options: withIcons(
        Object.keys(starRailPaths),
        (value) =>
          `https://sr.yatta.moe/hsr/assets/UI/profession/IconProfession${starRailPaths[value]}Small.png`,
      ),
    },
    {
      key: "type",
      label: "Combat type",
      quick: 2,
      options: inColor(
        [
          "Physical",
          "Fire",
          "Ice",
          "Lightning",
          "Wind",
          "Quantum",
          "Imaginary",
        ],
        (value) =>
          `https://sr.yatta.moe/hsr/assets/UI/attribute/IconAttribute${value.replace("Lightning", "Thunder")}.png`,
      ),
    },
    { ...rarity(5, 4), quick: 2 },
    {
      key: "warp",
      label: "5★ warp",
      options: plain(["Limited", "Standard"]),
    },
    {
      key: "faction",
      label: "Faction",
      options: plain([
        "Astral Express",
        "Stellaron Hunters",
        "Herta Space Station",
        "Belobog",
        "Xianzhou Alliance",
        "Interastral Peace Corporation",
        "Penacony",
        "Galaxy Rangers",
        "Amphoreus",
        "Planarcadia",
        "Another World",
        "Other",
      ]),
    },
  ],
  sorts: [
    newest,
    { label: "Rarity", by: ["-rarity", "-index"] },
    { label: "Path", by: ["path", "-rarity", "-index"] },
    { label: "Combat type", by: ["type", "-rarity", "-index"] },
  ],
};

const hoyowiki =
  "https://act-webstatic.hoyoverse.com/event-static-hoyowiki-admin";
const zenlessAttributes: Record<string, string> = {
  Physical:
    "2024/05/07/b34f33a07ddfae7bbd014a5e36443ea4_127526883819084638.png",
  Fire: "2024/05/07/f7bdcd7c6574c22e6c90f25cae025376_3782022421620830515.png",
  Ice: "2024/05/07/a99ef1d28678ab2e82b25099416e2802_8886922862138996075.png",
  Electric:
    "2024/05/07/23f0846bd60219d09ab419b831ce2de7_2106359761671844521.png",
  Ether: "2024/05/07/4b33b2be46b732ab987c6b12903bc8c4_6165206938504838110.png",
  Wind: "2026/05/07/ca1380b043acf79edd88488daa8f684f_9103230267957946619.png",
  Lumiflux:
    "2026/07/23/3434f5b56f2731a96cac79a625037150_8140029120562329519.png",
};

export const zenlessZoneZero: RosterControls = {
  groups: [
    {
      key: "specialty",
      label: "Specialty",
      quick: 1,
      options: withIcons(
        [
          "Attack",
          "Stun",
          "Anomaly",
          "Support",
          "Defense",
          "Rupture",
          "Armorer",
        ],
        (value) =>
          `https://raw.githubusercontent.com/frzyc/genshin-optimizer/master/libs/zzz/assets/src/common/specialty/Icon${value}.png`,
      ),
    },
    {
      key: "rank",
      label: "Rank",
      quick: 1,
      options: [
        { value: "S", label: "S-Rank", short: "S" },
        { value: "A", label: "A-Rank", short: "A" },
      ],
    },
    {
      key: "attribute",
      label: "Attribute",
      quick: 2,
      options: inColor(
        Object.keys(zenlessAttributes),
        (value) => `${hoyowiki}/${zenlessAttributes[value]}`,
      ),
    },
    {
      key: "attack",
      label: "Attack type",
      options: plain(["Slash", "Strike", "Pierce"]),
    },
    {
      key: "faction",
      label: "Faction",
      options: plain([
        "Cunning Hares",
        "Victoria Housekeeping Co.",
        "Belobog Heavy Industries",
        "New Eridu Defense Force",
        "Hollow Special Operations Section 6",
        "New Eridu Public Security",
        "Sons of Calydon",
        "Stars of Lyra",
        "Mockingbird",
        "Yunkui Summit",
        "Spook Shack",
        "Krampus Compliance Authority",
        "Angels of Delusion",
        "Roscaelifer",
      ]),
    },
    {
      key: "banner",
      label: "S-Rank banner",
      options: plain(["Limited", "Standard"]),
    },
  ],
  sorts: [
    newest,
    { label: "Rank", by: ["rank", "-index"] },
    { label: "Specialty", by: ["specialty", "rank", "-index"] },
    { label: "Attribute", by: ["attribute", "rank", "-index"] },
  ],
};

const wuwaUi =
  "https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common";
const wuwaAttributes: Record<string, string> = {
  Glacio: "Ice",
  Fusion: "Fire",
  Electro: "Thunder",
  Aero: "Wind",
  Spectro: "Light",
  Havoc: "Dark",
};
const wuwaWeapons: Record<string, string> = {
  Broadblade: "Sword",
  Sword: "Knife",
  Pistols: "Gun",
  Gauntlets: "Fist",
  Rectifier: "Magic",
};

export const wutheringWaves: RosterControls = {
  groups: [
    {
      key: "attribute",
      label: "Attribute",
      quick: 1,
      options: inColor(
        Object.keys(wuwaAttributes),
        (value) =>
          `${wuwaUi}/Image/IconElement/T_IconElement${wuwaAttributes[value]}2.webp`,
        // These come with a dark ground of their own, inside a pale halo.
      ).map((option) => ({ ...option, ground: undefined, zoom: 1.28 })),
    },
    { ...rarity(5, 4), quick: 1 },
    {
      key: "role",
      label: "Combat role",
      quick: 2,
      options: [
        { value: "Main Damage Dealer", short: "Main DPS" },
        { value: "Concerto Efficiency", short: "Concerto" },
        { value: "Support and Healer", short: "Support" },
      ],
    },
    {
      key: "weapon",
      label: "Weapon",
      options: withIcons(
        Object.keys(wuwaWeapons),
        (value) =>
          `${wuwaUi}/Atlas/SkillIcon/SkillIconNor/SP_IconNor${wuwaWeapons[value]}.webp`,
      ),
    },
    {
      key: "damage",
      label: "Main damage",
      options: plain([
        "Basic Attack",
        "Heavy Attack",
        "Resonance Skill",
        "Resonance Liberation",
        "Echo Skill",
      ]),
    },
    {
      key: "mechanic",
      label: "Mechanic",
      options: plain([
        "Aero Erosion",
        "Electro Flare",
        "Glacio Chafe",
        "Fusion Burst",
        "Spectro Frazzle",
        "Havoc Bane",
        "Tune Rupture",
        "Tune Strain",
        "Tune Concord",
        "Hack",
        "Unison",
      ]),
    },
  ],
  sorts: [
    newest,
    { label: "Rarity", by: ["-rarity", "-index"] },
    { label: "Attribute", by: ["attribute", "-rarity", "-index"] },
    { label: "Weapon", by: ["weapon", "-rarity", "-index"] },
  ],
};

// Class icons come in gold for the highest rarity.
const servantClasses: Record<string, number> = {
  Saber: 1,
  Archer: 2,
  Lancer: 3,
  Rider: 4,
  Caster: 5,
  Assassin: 6,
  Berserker: 7,
  Ruler: 9,
  Avenger: 11,
  "Moon Cancer": 23,
  Shielder: 8,
  "Alter Ego": 10,
  Foreigner: 25,
  Pretender: 28,
  Beast: 33,
};

export const fateGrandOrder: RosterControls = {
  groups: [
    {
      key: "class",
      label: "Class",
      quick: 1,
      options: Object.entries(servantClasses).map(([value, id]) => ({
        value,
        icon: `https://static.atlasacademy.io/NA/ClassIcons/class3_${id}.png`,
        colored: true,
      })),
    },
    {
      key: "card",
      trait: "np",
      label: "Noble Phantasm card",
      quick: 2,
      options: plain(["Buster", "Arts", "Quick"]),
    },
    {
      key: "target",
      trait: "np",
      label: "Noble Phantasm target",
      quick: 2,
      options: [
        { value: "AoE" },
        { value: "ST", label: "Single target", short: "ST" },
        { value: "Support", short: "Sup." },
      ],
    },
    rarity(5, 0),
    {
      key: "availability",
      label: "Availability",
      options: plain([
        "Limited",
        "Permanent",
        "Story-locked",
        "Welfare",
        "Friend Point",
      ]),
    },
    {
      key: "attribute",
      label: "Attribute",
      options: plain(["Sky", "Earth", "Human", "Star", "Beast"]),
    },
    {
      key: "deck",
      label: "Deck",
      options: plain(["QQQAB", "QQAAB", "QQABB", "QAAAB", "QAABB", "QABBB"]),
    },
  ],
  sorts: [
    newest,
    { label: "Rarity", by: ["-rarity", "class", "index"] },
    { label: "Class", by: ["class", "-rarity", "index"] },
    { label: "Max ATK", by: ["-atk", "index"] },
  ],
};

const operatorBranches: Record<string, string[]> = {
  Vanguard: [
    "Pioneer",
    "Charger",
    "Tactician",
    "Standard Bearer",
    "Agent",
    "Strategist",
  ],
  Guard: [
    "Centurion",
    "Fighter",
    "Arts Fighter",
    "Instructor",
    "Lord",
    "Swordmaster",
    "Soloblade",
    "Dreadnought",
    "Reaper",
    "Liberator",
    "Crusher",
    "Earthshaker",
    "Primal Guard",
    "Mercenary",
  ],
  Defender: [
    "Protector",
    "Guardian",
    "Juggernaut",
    "Arts Protector",
    "Duelist",
    "Fortress",
    "Sentry Protector",
    "Primal Protector",
  ],
  Sniper: [
    "Marksman",
    "Heavyshooter",
    "Artilleryman",
    "Deadeye",
    "Spreadshooter",
    "Besieger",
    "Flinger",
    "Hunter",
    "Loopshooter",
    "Skybreaker",
  ],
  Caster: [
    "Core Caster",
    "Splash Caster",
    "Mech-accord Caster",
    "Phalanx Caster",
    "Mystic Caster",
    "Chain Caster",
    "Blast Caster",
    "Primal Caster",
    "Shaper Caster",
  ],
  Medic: [
    "Medic",
    "Multi-target Medic",
    "Therapist",
    "Wandering Medic",
    "Incantation Medic",
    "Chain Medic",
    "Watchman",
  ],
  Supporter: [
    "Decel Binder",
    "Hexer",
    "Bard",
    "Abjurer",
    "Summoner",
    "Artificer",
    "Ritualist",
    "Supportive Ranger",
  ],
  Specialist: [
    "Executor",
    "Push Stroker",
    "Ambusher",
    "Hookmaster",
    "Geek",
    "Merchant",
    "Trapmaster",
    "Dollkeeper",
    "Alchemist",
    "Skyranger",
  ],
};

export const arknights: RosterControls = {
  groups: [
    {
      key: "class",
      label: "Class",
      quick: 1,
      options: withIcons(
        Object.keys(operatorBranches),
        (value) =>
          `https://raw.githubusercontent.com/Aceship/Arknight-Images/main/classes/class_${value.toLowerCase()}.png`,
      ),
    },
    { ...rarity(6, 1), quick: 2 },
    {
      key: "branch",
      label: "Branch",
      // There are too many to show without a class.
      parent: "class",
      options: Object.entries(operatorBranches).flatMap(([within, branches]) =>
        branches.map((value) => ({ value, within })),
      ),
    },
    {
      key: "availability",
      label: "Availability",
      options: plain(["Limited", "Collab", "Standard", "Kernel", "Welfare"]),
    },
    {
      key: "alter",
      label: "Alternate versions",
      options: [{ value: "Alter", label: "Alters only" }],
    },
    {
      key: "position",
      label: "Position",
      options: plain(["Melee", "Ranged"]),
    },
    {
      key: "tags",
      label: "Recruitment tag",
      // As in recruitment, each tag narrows the result.
      all: true,
      options: plain([
        "Crowd-Control",
        "Nuker",
        "Healing",
        "Support",
        "Starter",
        "DP-Recovery",
        "DPS",
        "Survival",
        "AoE",
        "Defense",
        "Slow",
        "Debuff",
        "Fast-Redeploy",
        "Shift",
        "Summon",
        "Robot",
        "Elemental",
        "Soar",
      ]),
    },
    {
      key: "faction",
      label: "Faction",
      options: plain([
        "Rhodes Island",
        "Yan",
        "Lungmen",
        "Ægir",
        "Bolívar",
        "Columbia",
        "Higashi",
        "Iberia",
        "Kazimierz",
        "Kjerag",
        "Laterano",
        "Leithanien",
        "Minos",
        "Rim Billiton",
        "Sami",
        "Sargon",
        "Siracusa",
        "Ursus",
        "Victoria",
        "Abyssal Hunters",
        "Babel",
        "Blacksteel Worldwide",
        "Elite Operators",
        "Karlan Trade",
        "Penguin Logistics",
        "Rhine Lab",
        "Sui",
      ]),
    },
  ],
  sorts: [
    { label: "Newest", by: ["-released", "-rarity"] },
    { label: "Rarity", by: ["-rarity", "class", "-released"] },
    { label: "Class and branch", by: ["class", "branch", "-rarity"] },
    { label: "DP cost", by: ["cost", "-rarity"] },
  ],
};

const schale = "https://schaledb.com/images";
const studentRoles: Record<string, string> = {
  Tank: "Tanker",
  Dealer: "DamageDealer",
  Healer: "Healer",
  Support: "Supporter",
  "T.S.": "Vehicle",
};
// The game tells these apart by color alone.
const attackTypes = {
  Explosive: "#a70c19",
  Piercing: "#a35f14",
  Corrosive: "#137973",
  Mystic: "#216f9c",
  Sonic: "#9431a5",
};

export const blueArchive: RosterControls = {
  groups: [
    {
      key: "attack",
      label: "Attack type",
      quick: 1,
      options: Object.entries(attackTypes).map(([value, ground]) => ({
        value,
        ground,
        icon: `${schale}/ui/Type_Attack.png`,
      })),
    },
    {
      key: "role",
      label: "Role",
      quick: 1,
      options: withIcons(
        Object.keys(studentRoles),
        (value) => `${schale}/ui/Role_${studentRoles[value]}.png`,
      ),
    },
    {
      key: "squad",
      label: "Squad type",
      quick: 2,
      options: plain(["Striker", "Special"]),
    },
    {
      key: "stars",
      label: "Starting rarity",
      quick: 2,
      options: stars(3, 1),
    },
    {
      key: "defense",
      label: "Defense type",
      options: plain(["Light", "Heavy", "Composite", "Special", "Elastic"]).map(
        (option) => ({ ...option, label: `${option.value} armor` }),
      ),
    },
    {
      key: "position",
      label: "Striker position",
      options: plain(["Front", "Middle", "Back"]),
    },
    {
      key: "availability",
      label: "Recruitment",
      options: plain(["Regular", "Limited", "Fest", "Event", "Archive"]),
    },
    {
      key: "school",
      label: "Academy",
      options: plain([
        "Abydos",
        "Gehenna",
        "Millennium",
        "Trinity",
        "Hyakkiyako",
        "Shanhaijing",
        "Red Winter",
        "Valkyrie",
        "Arius",
        "SRT",
        "Highlander",
        "Wildhunt",
        "Odyssey",
        "Other",
      ]),
    },
  ],
  sorts: [
    newest,
    { label: "Attack type", by: ["attack", "squad", "-index"] },
    { label: "Academy", by: ["school", "index"] },
    { label: "EX cost", by: ["cost", "index"] },
  ],
};

const nikkeCdn = "https://sg-tools-cdn.blablalink.com";
const nikkeElements: Record<string, string> = {
  Fire: "mm-46/jp-00/c891b37ff024e05d87b4ad6f973b800e.webp",
  Wind: "gg-12/ee-09/70ec733c708eb545b49c71d68888e058.webp",
  Iron: "db-63/db-10/e8a9180be4cb4bb433f917cbfc84707a.webp",
  Electric: "ba-54/fg-78/b0fb86996eb6871b36a3484b7ad4e37e.webp",
  Water: "gz-40/rw-59/0da17a1d598a61454d8a61e615483332.webp",
};
const nikkeClasses: Record<string, string> = {
  Attacker: "oo-76/ac-09/6337300758895c79f9afe8139500adcf.webp",
  Defender: "po-20/kg-32/6c30fdc2d204905edd388fc958359ec3.webp",
  Supporter: "qn-96/ng-53/e0ff69fe9e3cf29c55232d3590135811.webp",
};

export const nikke: RosterControls = {
  groups: [
    {
      key: "burst",
      label: "Burst",
      quick: 1,
      options: ["I", "II", "III"].map((value) => ({
        value,
        label: `Burst ${value}`,
        short: value,
      })),
    },
    {
      key: "element",
      label: "Code",
      quick: 1,
      // Each one beats the next.
      options: withIcons(
        Object.keys(nikkeElements),
        (value) => `${nikkeCdn}/${nikkeElements[value]}`,
      ),
    },
    {
      key: "class",
      label: "Class",
      quick: 2,
      options: withIcons(
        Object.keys(nikkeClasses),
        (value) => `${nikkeCdn}/${nikkeClasses[value]}`,
      ),
    },
    {
      key: "weapon",
      label: "Weapon",
      quick: 2,
      options: [
        { value: "AR", label: "Assault rifle", short: "AR" },
        { value: "SMG", label: "Submachine gun", short: "SMG" },
        { value: "SG", label: "Shotgun", short: "SG" },
        { value: "SR", label: "Sniper rifle", short: "SR" },
        { value: "RL", label: "Rocket launcher", short: "RL" },
        { value: "MG", label: "Machine gun", short: "MG" },
      ],
    },
    {
      key: "cooldown",
      label: "Burst cooldown",
      options: ["20", "40", "60"].map((value) => ({
        value,
        label: `${value} s`,
      })),
    },
    {
      key: "maker",
      label: "Manufacturer",
      options: plain(["Elysion", "Missilis", "Tetra", "Pilgrim", "Abnormal"]),
    },
    {
      key: "rarity",
      label: "Rarity",
      options: plain(["SSR", "SR", "R"]),
    },
    {
      key: "availability",
      label: "Availability",
      options: plain(["Not limited", "Limited", "Collab"]),
    },
    {
      key: "treasure",
      label: "Treasure",
      options: [{ value: "Treasure", label: "Has a Treasure" }],
    },
  ],
  sorts: [
    newest,
    { label: "Burst", by: ["burst", "cooldown", "-index"] },
    { label: "Code", by: ["element", "burst", "-index"] },
    { label: "Rarity", by: ["rarity", "-index"] },
  ],
};
