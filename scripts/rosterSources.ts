// Where each gacha roster comes from, and what its characters can be filtered
// and sorted by. src/utils/gachaFilters.ts decides how that looks in the app.
import { z } from "zod";
import type { Traits } from "../src/utils/rosterFilters.ts";

export interface Entry {
  id: number;
  name: string;
  imageUrl: string;
  // Undefined values keep what the roster already says.
  traits: Traits;
}
export interface Candidate extends Entry {
  // Tells characters with the same name apart, such as a class or an element.
  variant?: string;
}

async function getJson<T>(url: string, schema: z.ZodType<T>) {
  const response = await fetch(url, { signal: AbortSignal.timeout(90_000) });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  const { data, error } = schema.safeParse(await response.json());
  if (!error) return data;
  const [{ path, message }] = error.issues;
  throw new Error(`${url} changed: ${message} at ${path.join(".")}`);
}

// Fan-made extras. A roster is still worth refreshing without them.
const extra = <T>(request: Promise<T>) =>
  request.catch((error: unknown) => {
    console.warn(`::warning::Kept old traits. ${String(error)}`);
    return undefined;
  });

// Turns a game's internal word into the one its players see. The app also shows
// words it doesn't know, so a new element only needs a better name later.
function translator(game: string, words: Record<string, string>) {
  const unknown = new Set<string>();
  return (word: string) => {
    if (word in words) return words[word];
    if (!unknown.has(word))
      console.warn(`::warning::${game} has a new value: ${word}`);
    unknown.add(word);
    return capitalize(word);
  };
}

const unique = <T>(values: T[]) => [...new Set(values)];
const pick = <K extends string | number>(
  keys: K[],
  words: Partial<Record<K, string>>,
) => keys.flatMap((key) => words[key] ?? []);

const github = "https://raw.githubusercontent.com";
const now = Date.now() / 1000;

// Yatta also lists characters who are announced but not out yet.
const yatta = <T extends z.ZodRawShape>(shape: T) =>
  z.object({
    data: z.object({
      items: z.record(
        z.string(),
        z.object({
          id: z.union([z.string(), z.number()]),
          name: z.string(),
          icon: z.string(),
          release: z.number(),
          ...shape,
        }),
      ),
    }),
  });
const released = <T extends { id: string | number; release: number }>(
  items: Record<string, T>,
) =>
  Object.values(items)
    .filter(({ release }) => release <= now)
    // The Traveler's IDs end with an element.
    .map((item) => ({ ...item, id: parseInt(String(item.id)) }))
    .sort((a, b) => a.release - b.release || a.id - b.id);

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();

// HoYoverse publishes every banner's odds. The permanent one lists the
// characters who aren't limited.
async function standardBanner<T>(
  game: string,
  type: number,
  detail: z.ZodType<T>,
) {
  const base = `https://operation-webstatic.hoyoverse.com/gacha_info/${game}`;
  const { data } = await getJson(
    `${base}/gacha/list.json`,
    z.object({
      data: z.object({
        list: z.array(z.object({ gacha_id: z.string(), gacha_type: z.int() })),
      }),
    }),
  );
  const banner = data.list.find(({ gacha_type }) => gacha_type === type);
  if (!banner) throw new Error(`${game} has no permanent banner`);
  return getJson(`${base}/${banner.gacha_id}/en-us.json`, detail);
}

async function genshinImpact(): Promise<Candidate[]> {
  const client = `${github}/DimbreathBot/AnimeGameData/main/ExcelBinOutput`;
  const [{ data }, avatars, tagGroups, standard] = await Promise.all([
    getJson(
      "https://gi.yatta.moe/api/v2/en/avatar",
      yatta({
        rank: z.int(),
        // The dress-up dolls below have none.
        element: z.string().nullable(),
        weaponType: z.string(),
        region: z.string(),
      }),
    ),
    extra(
      getJson(
        `${client}/AvatarExcelConfigData.json`,
        z.array(
          z.object({
            id: z.int(),
            featureTagGroupID: z.int(),
            tags: z.array(z.string()).default([]),
          }),
        ),
      ),
    ),
    extra(
      getJson(
        `${client}/FeatureTagGroupExcelConfigData.json`,
        z.array(z.object({ groupID: z.int(), tagIDs: z.array(z.int()) })),
      ),
    ),
    extra(
      standardBanner(
        "hk4e/os_usa",
        200,
        z.object({
          r5_prob_list: z
            .array(z.object({ item_type: z.string(), item_name: z.string() }))
            .min(1),
        }),
      ),
    ),
  ]);
  const elements = translator("Genshin Impact", {
    Fire: "Pyro",
    Water: "Hydro",
    Wind: "Anemo",
    Electric: "Electro",
    Grass: "Dendro",
    Ice: "Cryo",
    Rock: "Geo",
  });
  const weapons = translator("Genshin Impact", {
    WEAPON_SWORD_ONE_HAND: "Sword",
    WEAPON_CLAYMORE: "Claymore",
    WEAPON_POLE: "Polearm",
    WEAPON_CATALYST: "Catalyst",
    WEAPON_BOW: "Bow",
  });
  // Characters with a unique story get a code of their own.
  const regions: Partial<Record<string, string>> = {
    MONDSTADT: "Mondstadt",
    LIYUE: "Liyue",
    INAZUMA: "Inazuma",
    SUMERU: "Sumeru",
    FONTAINE: "Fontaine",
    NATLAN: "Natlan",
    NODKRAI: "Nod-Krai",
    NODKRAI_ZIBAI: "Liyue",
    SNEZHNAYA: "Snezhnaya",
    SNEZHNAYA_STAR: "Snezhnaya",
    FATUI: "Snezhnaya",
  };
  const avatarById = new Map(avatars?.map((avatar) => [avatar.id, avatar]));
  const tagsByGroup = new Map(
    tagGroups?.map(({ groupID, tagIDs }) => [groupID, tagIDs]),
  );
  const standardNames = new Set(standard?.r5_prob_list.map((x) => x.item_name));
  // The game suggests roles as separate tags for field time and purpose.
  const roles = (id: number) => {
    const avatar = avatarById.get(id);
    const tags = avatar && tagsByGroup.get(avatar.featureTagGroupID);
    if (!tags) return undefined;
    const has = (tag: number) => tags.includes(tag);
    return [
      ...(has(1102) && has(1100) ? ["On-Field DPS"] : []),
      ...(has(1102) && has(1101) ? ["Off-Field DPS"] : []),
      ...(has(1103) ? ["Support"] : []),
      ...(has(1104) ? ["Survivability"] : []),
    ];
  };

  const items = released(data.items)
    // Dress-up dolls for player-made stages, not characters.
    .filter(({ name }) => !/^Manekina?$/.test(name));
  return items.map(({ id, name, icon, rank, weaponType, region }) => {
    // Neither can be wished for.
    const free = region === "MAINACTOR" || region === "RANGER";
    return {
      id,
      name,
      imageUrl: `https://gi.yatta.moe/assets/UI/${icon}.png`,
      traits: {
        // The Traveler has an entry for each element.
        element: unique(
          items
            .filter((form) => form.id === id)
            .flatMap(({ element }) =>
              element && element !== "None" ? elements(element) : [],
            ),
        ),
        rarity: rank,
        role: roles(id),
        weapon: weapons(weaponType),
        region: regions[region] ?? "Other",
        party:
          avatars &&
          pick(avatarById.get(id)?.tags ?? [], {
            AVATAR_TAG_MOONPHASE: "Moonsign",
            AVATAR_TAG_HEXENZIRKEL: "Hexerei",
          }),
        banner:
          rank < 5 || free
            ? []
            : standard && (standardNames.has(name) ? "Standard" : "Limited"),
      },
    };
  });
}

async function honkaiStarRail(): Promise<Candidate[]> {
  const client = `${github}/DimbreathBot/TurnBasedGameData/main/ExcelOutput`;
  const [{ data }, atlas, forms, standard] = await Promise.all([
    getJson(
      "https://sr.yatta.moe/api/v2/en/avatar",
      yatta({
        rank: z.int(),
        types: z.object({ pathType: z.string(), combatType: z.string() }),
      }),
    ),
    extra(
      getJson(
        `${client}/AvatarAtlas.json`,
        z.array(z.object({ AvatarID: z.int(), CampID: z.int().optional() })),
      ),
    ),
    extra(
      getJson(
        `${client}/MultiplePathAvatarConfig.json`,
        z.array(z.object({ AvatarID: z.int(), BaseAvatarID: z.int() })),
      ),
    ),
    extra(
      standardBanner(
        "hkrpg/prod_official_usa",
        1,
        z.object({
          items_avatar_star_5: z
            .array(z.object({ origin_item_id: z.int() }))
            .min(1),
        }),
      ),
    ),
  ]);
  const paths = translator("Honkai: Star Rail", {
    Warrior: "Destruction",
    Rogue: "The Hunt",
    Mage: "Erudition",
    Shaman: "Harmony",
    Warlock: "Nihility",
    Knight: "Preservation",
    Priest: "Abundance",
    Memory: "Remembrance",
    Elation: "Elation",
  });
  const types = translator("Honkai: Star Rail", {
    Physical: "Physical",
    Fire: "Fire",
    Ice: "Ice",
    Thunder: "Lightning",
    Wind: "Wind",
    Quantum: "Quantum",
    Imaginary: "Imaginary",
  });
  const factions: Partial<Record<number, string>> = {
    100: "Astral Express",
    101: "Stellaron Hunters",
    102: "Herta Space Station",
    103: "Belobog",
    104: "Xianzhou Alliance",
    105: "Interastral Peace Corporation",
    108: "Penacony",
    111: "Galaxy Rangers",
    113: "Xianzhou Alliance",
    114: "Xianzhou Alliance",
    116: "Amphoreus",
    117: "Another World",
    119: "Xianzhou Alliance",
    120: "Planarcadia",
  };
  const camps = new Map(atlas?.map((x) => [x.AvatarID, x.CampID]));
  const bases = new Map(forms?.map((x) => [x.AvatarID, x.BaseAvatarID]));
  const standardIds = new Set(
    standard?.items_avatar_star_5.map((x) => x.origin_item_id),
  );
  return released(data.items).map((item) => {
    const { id, name, icon, rank } = item;
    const path = paths(item.types.pathType);
    const camp = camps.get(id) ?? camps.get(bases.get(id) ?? id);
    return {
      id,
      name,
      variant: path,
      imageUrl: `https://sr.yatta.moe/hsr/assets/UI/avatar/medium/${icon}.png`,
      traits: {
        path,
        type: types(item.types.combatType),
        rarity: rank,
        faction: atlas && forms && (factions[camp ?? 0] ?? "Other"),
        // The Trailblazer joins for free.
        warp:
          rank < 5 || id >= 8001
            ? []
            : standard && (standardIds.has(id) ? "Standard" : "Limited"),
      },
    };
  });
}

async function zenlessZoneZero(): Promise<Candidate[]> {
  const store = `${github}/EnkaNetwork/API-docs/master/store/zzz`;
  const [agents, { en }, details] = await Promise.all([
    getJson(
      `${store}/avatars.json`,
      z.record(
        z.string(),
        z.object({
          Name: z.string(),
          CircleIcon: z.string(),
          Rarity: z.int(),
          ProfessionType: z.string(),
          ElementTypes: z.array(z.string()).min(1),
        }),
      ),
    ),
    getJson(
      `${store}/locs.json`,
      z.object({ en: z.record(z.string(), z.string()) }),
    ),
    extra(
      getJson(
        `${github}/LvlUrArti/ShiyuStats/HEAD/data/characters.json`,
        z.record(
          z.string(),
          z.object({
            id: z.string(),
            availability: z.string(),
            attack_type: z.string(),
            faction: z.string(),
            release_date: z.int().nullish(),
          }),
        ),
      ),
    ),
  ]);
  const attributes = translator("Zenless Zone Zero", {
    Physics: "Physical",
    Fire: "Fire",
    Ice: "Ice",
    Elec: "Electric",
    Ether: "Ether",
    Wind: "Wind",
    Lumen: "Lumiflux",
  });
  // Several squads belong to one larger faction.
  const factions: Partial<Record<string, string>> = {
    "Obol Squad": "New Eridu Defense Force",
    "Defense Force - Silver Squad": "New Eridu Defense Force",
    "Criminal Investigation Special Response Team": "New Eridu Public Security",
    "Criminal Investigation Special Response Team (Jane Doe)":
      "New Eridu Public Security",
    "Metropolitan Order Division": "New Eridu Public Security",
    "External Strategy Department": "Roscaelifer",
    "Airspace Patrol Department": "Roscaelifer",
    "Flint Workshop": "Roscaelifer",
  };
  const detailById = new Map(
    Object.values(details ?? {}).map((detail) => [Number(detail.id), detail]),
  );
  return Object.entries(agents).flatMap(([key, agent]) => {
    const id = Number(key);
    const name = en[agent.Name];
    const detail = detailById.get(id);
    return name
      ? {
          id,
          name,
          imageUrl: `https://enka.network${agent.CircleIcon}`,
          traits: {
            specialty: agent.ProfessionType,
            // Miyabi's Frost counts as Ice, which comes last.
            attribute: attributes(agent.ElementTypes.at(-1)!),
            rank: agent.Rarity === 4 ? "S" : "A",
            attack: detail?.attack_type.split(", ").filter(Boolean),
            faction: detail && (factions[detail.faction] ?? detail.faction),
            banner:
              detail &&
              pick([detail.availability], {
                "Limited S": "Limited",
                "Standard S": "Standard",
              }),
            released: detail?.release_date ?? undefined,
          },
        }
      : [];
  });
}

async function wutheringWaves(): Promise<Candidate[]> {
  const [{ roleList }, details] = await Promise.all([
    getJson(
      "https://api.encore.moe/en/character",
      z.object({
        roleList: z.array(
          z.object({
            Id: z.int(),
            Name: z.string(),
            RoleHeadIcon: z.url(),
            QualityId: z.int(),
            Element: z.object({ Name: z.string() }),
            WeaponType: z.object({ Name: z.string() }),
          }),
        ),
      }),
    ),
    extra(
      getJson(
        `${github}/Arikatsu/WutheringWaves_Data/HEAD/BinData/role/roleinfo.json`,
        z.array(
          z.object({
            Id: z.int(),
            Tag: z.array(z.int()),
            Priority: z.int(),
          }),
        ),
      ),
    ),
  ]);
  const detailById = new Map(details?.map((detail) => [detail.Id, detail]));
  return roleList.map((item) => {
    const detail = detailById.get(item.Id);
    // The game keeps all of these in one list.
    const tags = (words: Partial<Record<number, string>>) =>
      detail && pick(detail.Tag, words);
    return {
      id: item.Id,
      name: item.Name,
      imageUrl: item.RoleHeadIcon,
      traits: {
        attribute: item.Element.Name,
        rarity: item.QualityId,
        weapon: item.WeaponType.Name,
        role: tags({
          1: "Support and Healer",
          2: "Main Damage Dealer",
          3: "Concerto Efficiency",
        }),
        damage: tags({
          4: "Basic Attack",
          5: "Heavy Attack",
          6: "Resonance Skill",
          7: "Resonance Liberation",
          37: "Echo Skill",
        }),
        mechanic: tags({
          24: "Aero Erosion",
          25: "Electro Flare",
          26: "Glacio Chafe",
          27: "Fusion Burst",
          28: "Spectro Frazzle",
          29: "Havoc Bane",
          33: "Tune Rupture",
          36: "Tune Strain",
          38: "Hack",
          39: "Unison",
          40: "Tune Concord",
        }),
        // Not a date, but it rises with every release.
        released: detail?.Priority,
      },
    };
  });
}

// These share both their name and class.
const servantVariants: Record<number, string> = {
  220: "Summer",
  424: "Male",
  425: "Female",
};

async function fateGrandOrder(): Promise<Candidate[]> {
  const chaldea = `${github}/chaldea-center/chaldea-data/main/dist`;
  const [servants, details, wiki] = await Promise.all([
    getJson(
      "https://api.atlasacademy.io/export/NA/basic_servant.json",
      z.array(
        z.object({
          collectionNo: z.int(),
          name: z.string(),
          type: z.string(),
          className: z.string(),
          attribute: z.string(),
          face: z.url(),
        }),
      ),
    ),
    extra(
      getJson(
        "https://api.atlasacademy.io/export/NA/nice_servant.json",
        z.array(
          z.object({
            collectionNo: z.int(),
            type: z.string(),
            rarity: z.int(),
            atkMax: z.int(),
            ascensionAdd: z.object({
              attribute: z.object({
                ascension: z.record(z.string(), z.string()),
              }),
            }),
            cards: z.array(z.string()),
            noblePhantasms: z.array(
              z.object({
                card: z.string(),
                effectFlags: z.array(z.string()),
              }),
            ),
          }),
        ),
      ),
    ),
    extra(
      getJson(
        `${chaldea}/version.json`,
        z.object({
          files: z.record(z.string(), z.object({ filename: z.string() })),
        }),
      ).then(({ files }) =>
        Promise.all(
          Object.values(files)
            .filter(({ filename }) => filename.startsWith("wiki.servants."))
            .map(({ filename }) =>
              getJson(
                `${chaldea}/${filename}`,
                z.array(
                  z.object({
                    collectionNo: z.int(),
                    obtains: z.array(z.string()).default([]),
                  }),
                ),
              ),
            ),
        ),
      ),
    ),
  ]);
  const sameName = [
    "Saber",
    "Archer",
    "Lancer",
    "Rider",
    "Caster",
    "Assassin",
    "Berserker",
    "Ruler",
    "Avenger",
    "Shielder",
    "Foreigner",
    "Pretender",
    "Beast",
  ];
  const classes = translator("Fate/Grand Order", {
    ...Object.fromEntries(sameName.map((name) => [name.toLowerCase(), name])),
    moonCancer: "Moon Cancer",
    alterEgo: "Alter Ego",
    beastEresh: "Beast",
  });
  const cards: Record<string, string> = { 1: "Arts", 2: "Buster", 3: "Quick" };
  const targets = translator("Fate/Grand Order", {
    attackEnemyAll: "AoE",
    attackEnemyOne: "ST",
    support: "Support",
  });
  const obtained = new Map(
    wiki?.flat().map((item) => [item.collectionNo, item.obtains]),
  );
  // Someone on a limited banner is limited, even if they were free once.
  const availability = (from: string[]) =>
    from.includes("limited")
      ? "Limited"
      : from.includes("story")
        ? "Story-locked"
        : from.includes("eventReward") || from.includes("heroine")
          ? "Welfare"
          : from.includes("permanent")
            ? "Permanent"
            : from.includes("friendPoint")
              ? "Friend Point"
              : [];
  const isServant = (item: { collectionNo: number; type: string }) =>
    item.collectionNo > 0 && item.type !== "enemyCollectionDetail";
  const detailByNumber = new Map(
    details?.filter(isServant).map((item) => [item.collectionNo, item]),
  );
  return servants
    .filter(isServant)
    .sort((a, b) => a.collectionNo - b.collectionNo)
    .map((servant) => {
      const { collectionNo: number, name } = servant;
      const className = classes(servant.className);
      const detail = detailByNumber.get(number);
      const from = obtained.get(number);
      return {
        id: number,
        name,
        variant: servantVariants[number] ?? className,
        imageUrl: servant.face,
        traits: {
          class: className,
          // The other file has Mash before she gains a star.
          rarity: detail?.rarity,
          // Card and target stay together, since some have two kinds.
          np:
            detail &&
            unique(
              detail.noblePhantasms.map(
                ({ card, effectFlags }) =>
                  `${cards[card] ?? card} ${targets(effectFlags[0])}`,
              ),
            ),
          availability: from && availability(from),
          // A few change with their ascension.
          attribute:
            detail &&
            unique([
              servant.attribute,
              ...Object.values(detail.ascensionAdd.attribute.ascension),
            ]).map(capitalize),
          deck:
            detail &&
            ["3", "1", "2"]
              .flatMap((card) => detail.cards.filter((item) => item === card))
              .map((card) => cards[card][0])
              .join(""),
          atk: detail?.atkMax,
        },
      };
    });
}

const operatorClasses = {
  PIONEER: "Vanguard",
  WARRIOR: "Guard",
  TANK: "Defender",
  SNIPER: "Sniper",
  CASTER: "Caster",
  MEDIC: "Medic",
  SUPPORT: "Supporter",
  SPECIAL: "Specialist",
};

async function arknights(): Promise<Candidate[]> {
  const excel = `${github}/ArknightsAssets/ArknightsGamedata/master/en/gamedata/excel`;
  const powers = z.object({
    nationId: z.string().nullable(),
    groupId: z.string().nullable(),
    teamId: z.string().nullable(),
  });
  const operator = z.object({
    name: z.string(),
    rarity: z.string(),
    isNotObtainable: z.boolean(),
    profession: z.string(),
    subProfessionId: z.string(),
    position: z.string(),
    tagList: z.array(z.string()).nullable(),
    isSpChar: z.boolean(),
    classicPotentialItemId: z.string().nullable(),
    itemObtainApproach: z.string().nullable(),
    mainPower: powers.nullish(),
    subPower: z.array(powers).nullish(),
    phases: z.array(
      z.object({
        attributesKeyFrames: z.array(
          z.object({ data: z.object({ cost: z.int() }) }),
        ),
      }),
    ),
  });
  const [operators, patch, equip, gacha, handbook, dates] = await Promise.all([
    getJson(`${excel}/character_table.json`, z.record(z.string(), z.unknown())),
    getJson(
      `${excel}/char_patch_table.json`,
      z.object({
        infos: z.record(z.string(), z.object({ tmplIds: z.array(z.string()) })),
        patchChars: z.record(z.string(), operator),
      }),
    ),
    getJson(
      `${excel}/uniequip_table.json`,
      z.object({
        subProfDict: z.record(
          z.string(),
          z.object({ subProfessionName: z.string() }),
        ),
      }),
    ),
    getJson(
      `${excel}/gacha_table.json`,
      z.object({
        gachaPoolClient: z.array(
          z.object({
            limitParam: z.object({ limitedCharId: z.string() }).nullish(),
          }),
        ),
      }),
    ),
    getJson(
      `${excel}/handbook_info_table.json`,
      z.object({
        handbookDict: z.record(
          z.string(),
          z.object({ isLimited: z.boolean() }),
        ),
      }),
    ),
    extra(operatorDates()),
  ]);
  const classes = translator("Arknights", operatorClasses);
  const limited = new Set(
    gacha.gachaPoolClient.map(({ limitParam }) => limitParam?.limitedCharId),
  );
  // The nations, then the groups players know by name.
  const factions = {
    rhodes: "Rhodes Island",
    yan: "Yan",
    lungmen: "Lungmen",
    egir: "Ægir",
    bolivar: "Bolívar",
    columbia: "Columbia",
    higashi: "Higashi",
    iberia: "Iberia",
    kazimierz: "Kazimierz",
    kjerag: "Kjerag",
    laterano: "Laterano",
    leithanien: "Leithanien",
    minos: "Minos",
    rim: "Rim Billiton",
    sami: "Sami",
    sargon: "Sargon",
    siracusa: "Siracusa",
    ursus: "Ursus",
    victoria: "Victoria",
    abyssal: "Abyssal Hunters",
    babel: "Babel",
    blacksteel: "Blacksteel Worldwide",
    elite: "Elite Operators",
    karlan: "Karlan Trade",
    penguin: "Penguin Logistics",
    rhine: "Rhine Lab",
    sui: "Sui",
  };
  return (
    Object.entries(operators)
      // The table also holds summons and devices.
      .filter(([key]) => /^char_\d+_/.test(key))
      .map(([key, item]) => [key, operator.parse(item)] as const)
      .filter(([, item]) => !item.isNotObtainable)
      .map(([key, item]) => {
        // Amiya can switch between classes.
        const forms = [
          item,
          ...(patch.infos[key]?.tmplIds ?? []).flatMap(
            (id) => patch.patchChars[id] ?? [],
          ),
        ];
        const each = (read: (form: typeof item) => string) =>
          unique(forms.map(read));
        const group = [item.mainPower, ...(item.subPower ?? [])].flatMap(
          (power) =>
            [power?.nationId, power?.groupId, power?.teamId].flatMap(
              (id) => id ?? [],
            ),
        );
        return {
          id: parseInt(key.slice("char_".length)),
          name: item.name,
          // jsDelivr sometimes refuses files from a repository this large.
          imageUrl: `${github}/yuanyan3060/ArknightsGameResource/main/avatar/${key}.png`,
          traits: {
            class: each((form) => classes(form.profession)),
            rarity: Number(item.rarity.replace("TIER_", "")),
            branch: each(
              (form) =>
                equip.subProfDict[form.subProfessionId].subProfessionName,
            ),
            availability: limited.has(key)
              ? "Limited"
              : handbook.handbookDict[key]?.isLimited
                ? "Collab"
                : item.classicPotentialItemId
                  ? "Kernel"
                  : item.itemObtainApproach?.includes("Headhunting")
                    ? "Standard"
                    : "Welfare",
            position: each((form) => capitalize(form.position)),
            tags: (item.tagList ?? []).filter(Boolean),
            faction: unique(pick(group, factions)),
            alter: item.isSpChar ? "Alter" : [],
            cost: item.phases.at(-1)?.attributesKeyFrames.at(-1)?.data.cost,
            released: dates?.get(key),
          },
        };
      })
  );
}

// The game doesn't say when operators came out. These are the Chinese server's
// dates, which the global one follows closely enough to sort by.
async function operatorDates() {
  const dates = new Map<string, number>();
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const query = new URLSearchParams({
      action: "cargoquery",
      format: "json",
      tables: "chara,char_obtain",
      join_on: "chara._pageName=char_obtain._pageName",
      fields: "chara.charId=id,char_obtain.cnOnlineTime=date",
      limit: String(pageSize),
      offset: String(offset),
    });
    const { cargoquery } = await getJson(
      `https://prts.wiki/api.php?${query}`,
      z.object({
        cargoquery: z.array(
          z.object({
            title: z.object({
              id: z.string().nullable(),
              date: z.string().nullable(),
            }),
          }),
        ),
      }),
    );
    for (const { title } of cargoquery)
      if (title.id && title.date) dates.set(title.id, dateNumber(title.date));
    if (cargoquery.length < pageSize) return dates;
  }
}

// 2026-12-23 becomes 20261223.
const dateNumber = (date: string) =>
  Number(date.slice(0, 10).replaceAll("-", ""));

async function blueArchive(): Promise<Candidate[]> {
  const table = await getJson(
    "https://schaledb.com/data/en/students.min.json",
    z.record(
      z.string(),
      z.object({
        Id: z.int(),
        Name: z.string(),
        DefaultOrder: z.number(),
        // Japan, global, then China.
        IsReleased: z.tuple([z.boolean(), z.boolean(), z.boolean()]),
        IsLimited: z.tuple([z.int(), z.int(), z.int()]),
        LinkedCharacterId: z.int().nullish(),
        BulletType: z.string(),
        ArmorType: z.string(),
        TacticRole: z.string(),
        SquadType: z.string(),
        Position: z.string(),
        School: z.string(),
        StarGrade: z.int(),
        Skills: z.object({ Ex: z.object({ Cost: z.array(z.int()) }) }),
      }),
    ),
  );
  const attacks = translator("Blue Archive", {
    Explosion: "Explosive",
    Pierce: "Piercing",
    Chemical: "Corrosive",
    Mystic: "Mystic",
    Sonic: "Sonic",
  });
  const armor = translator("Blue Archive", {
    LightArmor: "Light",
    HeavyArmor: "Heavy",
    CompositeArmor: "Composite",
    Unarmed: "Special",
    ElasticArmor: "Elastic",
  });
  const roles = translator("Blue Archive", {
    Tanker: "Tank",
    DamageDealer: "Dealer",
    Healer: "Healer",
    Supporter: "Support",
    Vehicle: "T.S.",
  });
  const squads = translator("Blue Archive", {
    Main: "Striker",
    Support: "Special",
  });
  // Guests from other series share one group.
  const schools: Partial<Record<string, string>> = {
    RedWinter: "Red Winter",
    WildHunt: "Wildhunt",
    ETC: "Other",
    Tokiwadai: "Other",
    Sakugawa: "Other",
  };
  const availability = ["Regular", "Limited", "Event", "Fest", "Archive"];
  const students = Object.values(table)
    .filter(({ IsReleased }) => IsReleased[1])
    .sort((a, b) => a.DefaultOrder - b.DefaultOrder || a.Id - b.Id);
  return students.map((student) => {
    const { Id, Name, School } = student;
    // Hoshino (Armed) is a tank and a dealer in two records.
    const forms = students.filter(
      (other) =>
        other.Id === Id ||
        (other.LinkedCharacterId === Id && other.Name === Name),
    );
    return {
      id: Id,
      name: Name,
      imageUrl: `https://schaledb.com/images/student/collection/${Id}.webp`,
      traits: {
        attack: unique(forms.map((form) => attacks(form.BulletType))),
        role: unique(forms.map((form) => roles(form.TacticRole))),
        squad: squads(student.SquadType),
        defense: unique(forms.map((form) => armor(form.ArmorType))),
        availability: availability[student.IsLimited[1]] ?? [],
        school: schools[School] ?? School,
        // Every special stands at the back, so it says nothing about them.
        position:
          student.SquadType === "Main"
            ? unique(forms.map((form) => form.Position))
            : [],
        stars: student.StarGrade,
        cost: student.Skills.Ex.Cost.at(-1),
      },
    };
  });
}

async function nikke(): Promise<Candidate[]> {
  const api = "https://nikke-api.pages.dev/api";
  const skillPage = (offset: number) =>
    getJson(
      `${api}/skills?limit=500&offset=${offset}&fields=id,skill_cooltime,references`,
      z.object({
        count: z.int(),
        rows: z.array(
          z.object({
            skill_cooltime: z.int().optional(),
            references: z
              .array(
                z.object({ characterId: z.int().optional(), slot: z.string() }),
              )
              .optional(),
          }),
        ),
      }),
    );
  const [{ characters }, skills, favorites, recruitments, codes] =
    await Promise.all([
      getJson(
        `${api}/nikkes?lang=en`,
        z.object({
          characters: z.array(
            z.object({
              id: z.int(),
              resourceId: z.int(),
              name: z.string(),
              rarity: z.string(),
              class: z.string(),
              burst: z.string(),
              element: z.string(),
              corporation: z.string(),
              weapon: z.object({ type: z.string() }),
              images: z.object({ medium: z.url() }),
            }),
          ),
        }),
      ),
      extra(
        skillPage(0).then(async (first) => {
          const rows = [...first.rows];
          while (rows.length < first.count) {
            const next = await skillPage(rows.length);
            if (!next.rows.length) break;
            rows.push(...next.rows);
          }
          return rows;
        }),
      ),
      extra(
        getJson(
          `${api}/favorites?lang=en`,
          z.object({
            favorites: z.array(
              z.object({
                type: z.string(),
                character: z.object({ id: z.int() }).nullish(),
              }),
            ),
          }),
        ),
      ),
      extra(
        getJson(
          `${api}/recruitments?limit=500`,
          z.object({
            recruitments: z.array(
              z.object({
                nikkeId: z.int().nullish(),
                kind: z.string(),
                start: z.string(),
              }),
            ),
          }),
        ),
      ),
      extra(
        getJson(
          `${api}/ids?limit=500`,
          z.object({
            rows: z.array(
              z.object({ characterId: z.int(), name_code: z.int() }),
            ),
          }),
        ),
      ),
    ]);

  const cooldowns = new Map<number, number>();
  for (const { references, skill_cooltime } of skills ?? [])
    for (const { characterId, slot } of references ?? [])
      if (characterId && slot === "ulti_skill" && skill_cooltime)
        cooldowns.set(characterId, skill_cooltime / 100);
  const treasures = new Set(
    favorites?.favorites
      .filter(({ type }) => type === "Favorite")
      .map(({ character }) => character?.id),
  );

  const byId = new Map(characters.map((item) => [item.id, item]));
  const firstBanner = new Map<number, number>();
  const limited = new Set<number>();
  for (const { nikkeId, kind, start } of recruitments?.recruitments ?? []) {
    let item = byId.get(nikkeId ?? 0);
    // The source credits Sakura's banner to the free SR of the same name.
    if (item && item.rarity !== "SSR")
      item = characters.find(
        ({ name, rarity }) => name === item?.name && rarity === "SSR",
      );
    if (!item) continue;
    const date = dateNumber(start);
    firstBanner.set(item.id, Math.min(date, firstBanner.get(item.id) ?? date));
    if (kind === "limited") limited.add(item.id);
  }
  // Free characters never had a banner. Collab partners arrived together, and
  // later codes rise with each release, so either gives a close guess.
  const codeOf = new Map(
    codes?.rows.map((row) => [row.characterId, row.name_code]),
  );
  const launch = 20221104;
  const firstLaterCode = 5047;
  const releaseDate = ({
    id,
    corporation,
    resourceId,
  }: (typeof characters)[0]) => {
    const known = firstBanner.get(id);
    const code = codeOf.get(id);
    if (known || !code || !recruitments) return known;
    if (corporation === "ABNORMAL") {
      const series = (value: number) => Math.floor(value / 10);
      const partners = characters
        .filter((item) => series(item.resourceId) === series(resourceId))
        .flatMap((item) => firstBanner.get(item.id) ?? []);
      if (partners.length) return Math.min(...partners);
    }
    if (code < firstLaterCode) return launch;
    const [, date = launch] = [...firstBanner]
      .map(([other, date]) => [codeOf.get(other) ?? 0, date] as const)
      .filter(([other]) => other >= firstLaterCode && other < code)
      .reduce<readonly [number, number?]>(
        (best, item) => (item[0] > best[0] ? item : best),
        [0],
      );
    return date;
  };

  const bursts = (id: number, burst: string) => {
    if (burst === "All") return ["I", "II", "III"];
    // Rapi: Red Hood steps in when a team has no Burst I. Only her skill's text
    // says so.
    return id === 16 ? ["I", "III"] : [burst];
  };
  return characters.map((item) => {
    const maker = capitalize(item.corporation);
    return {
      id: item.resourceId,
      name: item.name,
      variant: maker,
      imageUrl: item.images.medium,
      traits: {
        burst: bursts(item.resourceId, item.burst),
        element: item.element === "Electronic" ? "Electric" : item.element,
        class: item.class,
        weapon: item.weapon.type,
        maker,
        rarity: item.rarity,
        cooldown: cooldowns.get(item.id),
        availability:
          item.corporation === "ABNORMAL"
            ? "Collab"
            : recruitments &&
              (limited.has(item.id) ? "Limited" : "Not limited"),
        treasure: favorites && (treasures.has(item.id) ? "Treasure" : []),
        released: releaseDate(item),
      },
    };
  });
}

// The file names match the imports in src/utils/gacha.ts.
export const sources: Record<string, () => Promise<Candidate[]>> = {
  "genshin-impact": genshinImpact,
  "honkai-star-rail": honkaiStarRail,
  "zenless-zone-zero": zenlessZoneZero,
  "wuthering-waves": wutheringWaves,
  "fate-grand-order": fateGrandOrder,
  arknights,
  "blue-archive": blueArchive,
  nikke,
};

const byRelease = (a: Entry, b: Entry) =>
  // Someone without a date is too new to have one.
  Number(a.traits.released ?? Infinity) -
    Number(b.traits.released ?? Infinity) || a.id - b.id;
const classOrder = Object.values(operatorClasses);
const rarestFirst = (a: Entry, b: Entry) => {
  const classIndex = ({ traits }: Entry) =>
    classOrder.indexOf([traits.class].flat()[0] as string);
  return (
    Number(b.traits.rarity) - Number(a.traits.rarity) ||
    classIndex(a) - classIndex(b) ||
    byRelease(b, a)
  );
};

// How a new board starts. The other sources already come oldest first.
export const orders: Partial<Record<string, (a: Entry, b: Entry) => number>> = {
  "zenless-zone-zero": byRelease,
  "wuthering-waves": byRelease,
  nikke: byRelease,
  arknights: rarestFirst,
};
