import { useState } from "react";
import CollectionTile from "./CollectionTile";
import CollectionPreview from "./CollectionPreview";
import { Button, Checkbox, FormControlLabel, IconButton } from "@mui/material";
import ArrowBack from "@mui/icons-material/ArrowBack";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";

import { seasons, type AnimeSeason } from "../utils/Tenrai";
import { useFullSeason, type SeasonResult } from "./useFullSeason";

const firstYear = 1917;
const capitalize = (name: string) => name[0].toUpperCase() + name.slice(1);

export default function SeasonPicker({
  value,
  onChange,
  lineup,
  onBack,
}: {
  value: AnimeSeason;
  onChange: (season: AnimeSeason) => void;
  lineup: SeasonResult[];
  onBack: () => void;
}) {
  const { year, season, continuing } = value;

  const [preview, setPreview] = useState<AnimeSeason["season"]>();
  const target = preview ?? season;
  const resultForPreview = lineup[seasons.indexOf(target)];
  const full = useFullSeason(
    { ...value, season: target },
    resultForPreview,
    !!preview
  );

  const lastYear = new Date().getFullYear() + 1;
  return (
    <div className="seasonPicker">
      <div className="seasonNavigation">
        <Button startIcon={<ArrowBack />} onClick={onBack}>
          Collections
        </Button>
        <div className="yearPicker">
          <IconButton
            aria-label="Previous year"
            disabled={year === firstYear}
            onClick={() => onChange({ ...value, year: year - 1 })}
          >
            <ChevronLeft />
          </IconButton>
          <select
            aria-label="Year"
            value={year}
            onChange={(event) =>
              onChange({ ...value, year: Number(event.target.value) })
            }
          >
            {Array.from({ length: lastYear - firstYear + 1 }, (_, i) => (
              <option key={i}>{lastYear - i}</option>
            ))}
          </select>
          <IconButton
            aria-label="Next year"
            disabled={year === lastYear}
            onClick={() => onChange({ ...value, year: year + 1 })}
          >
            <ChevronRight />
          </IconButton>
        </div>
        <FormControlLabel
          control={
            <Checkbox
              checked={continuing}
              onChange={(_, checked) =>
                onChange({ ...value, continuing: checked })
              }
            />
          }
          label="Include continuing shows"
        />
      </div>
      <div className="seasonGrid" role="group" aria-label="Choose a season">
        {seasons.map((name, index) => {
          const result = lineup[index];
          const highlights = result.data?.highlights;
          const label = capitalize(name);
          return (
            <CollectionTile
              key={name}
              label={label}
              covers={highlights}
              total={result.data?.total}
              selected={name === season}
              loading={result.isFetching && !highlights}
              error={result.isError}
              onSelect={() => {
                onChange({ ...value, season: name });
                if (result.isError) void result.refetch();
              }}
              previewLabel={`${label} ${year}`}
              onPreview={() => setPreview(name)}
            />
          );
        })}
      </div>
      {preview && (
        <CollectionPreview
          title={`${capitalize(preview)} ${year}${
            continuing ? "" : " premieres"
          }`}
          items={full.data ?? resultForPreview.data?.items ?? []}
          loading={full.isFetching}
          onRetry={full.isError ? () => void full.refetch() : undefined}
          onClose={() => setPreview(undefined)}
          action={`${
            preview === season ? "Continue with" : "Choose"
          } ${capitalize(preview)} ${year}`}
          onChoose={() => {
            setPreview(undefined);
            onChange({ ...value, season: preview });
          }}
        />
      )}
    </div>
  );
}
