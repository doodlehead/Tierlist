import { useRef, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import CollectionTile from "./CollectionTile";
import CollectionPreview from "./CollectionPreview";
import RankingOptions from "./RankingOptions";
import { chartSelection, useSeasonSelection } from "./rankingSelection";
import SeasonPicker from "./SeasonPicker";
import type { Ranking } from "../../saves/storage";
import { useSeasonLineup } from "./useSeasonLineup";
import { charts, type Size } from "../../utils/animeBoards";
import { chartQuery } from "../../utils/animeQueries";
import { currentSeason, seasons } from "../../utils/animeSeasons";
import { capitalize, type CharacterDragItem } from "../../utils/common";
import "./AnimeCollections.css";

type Chart = (typeof charts)[number];

export default function AnimeCollections({
  onStart,
}: {
  // Also names the tile that was chosen.
  onStart: (ranking: Ranking, button: HTMLButtonElement, tile: string) => void;
}) {
  const [collection, setCollection] = useState<Chart | "season">();
  const [preview, setPreview] = useState<Chart>();
  const [chartSize, setChartSize] = useState(25);
  const [seasonSize, setSeasonSize] = useState<Size>(25);
  const [period, setPeriod] = useState(currentSeason);
  const footer = useRef<HTMLDivElement>(null);
  const seasonButton = useRef<HTMLButtonElement>(null);
  const seasonHeading = useRef<HTMLHeadingElement>(null);
  const bySeason = collection === "season";

  const chartResults = useQueries({
    queries: charts.map(({ id }) => chartQuery(id)),
  });
  const chartResult = (chart: Chart) => chartResults[charts.indexOf(chart)];
  const previewResult = preview && chartResult(preview);

  const lineup = useSeasonLineup(period, bySeason);
  const seasonResult = lineup[seasons.indexOf(period.season)];
  const seasonSelection = useSeasonSelection(
    period,
    seasonSize,
    seasonResult,
    bySeason,
  );
  const highlights = seasonResult.data?.highlights;
  // Keep the last covers on the By season tile while another season loads.
  const [lastSeasonCovers, setLastSeasonCovers] =
    useState<CharacterDragItem[]>();
  if (highlights?.length && highlights !== lastSeasonCovers)
    setLastSeasonCovers(highlights);

  const scrollToFooter = () =>
    requestAnimationFrame(() =>
      footer.current?.scrollIntoView({ block: "nearest" }),
    );

  const chooseChart = (chart: Chart) => {
    setCollection(chart);
    setPreview(undefined);
    scrollToFooter();
  };

  const chooseSeason = () => {
    setCollection("season");
    setPreview(undefined);
    requestAnimationFrame(() => {
      seasonHeading.current?.focus({ preventScroll: true });
      seasonHeading.current?.scrollIntoView({ block: "nearest" });
    });
  };

  return (
    <section className="collections" aria-labelledby="collection-heading">
      {!bySeason && (
        <div className="collectionChoices">
          <h2 id="collection-heading">Pick an anime collection</h2>
          <div className="charts">
            {charts.map((chart) => {
              const result = chartResult(chart);
              return (
                <CollectionTile
                  key={chart.id}
                  label={chart.label}
                  covers={result.data}
                  selected={collection === chart}
                  loading={result.isFetching && !result.data}
                  error={result.isError}
                  onSelect={() => {
                    chooseChart(chart);
                    if (result.isError) void result.refetch();
                  }}
                  onPreview={() => setPreview(chart)}
                />
              );
            })}
            <CollectionTile
              label="By season"
              buttonRef={seasonButton}
              covers={highlights ?? lastSeasonCovers}
              loading={seasonResult.isFetching && !seasonResult.data}
              error={seasonResult.isError}
              onSelect={() => {
                chooseSeason();
                if (seasonResult.isError) void seasonResult.refetch();
              }}
            />
          </div>
        </div>
      )}
      {preview && previewResult && (
        <CollectionPreview
          title={`${preview.label} anime`}
          count={`Top ${chartSize}`}
          total={chartSize}
          ranked
          items={previewResult.data?.slice(0, chartSize) ?? []}
          loading={previewResult.isFetching}
          onRetry={
            previewResult.isError
              ? () => void previewResult.refetch()
              : undefined
          }
          onClose={() => setPreview(undefined)}
          action={`${collection === preview ? "Continue with" : "Choose"} ${
            preview.label
          }`}
          onChoose={() => chooseChart(preview)}
        />
      )}
      {collection && (
        <div className="collectionOptions">
          {bySeason && (
            <>
              <h2 ref={seasonHeading} tabIndex={-1} id="collection-heading">
                Pick a season
              </h2>
              <SeasonPicker
                value={period}
                onChange={(next) => {
                  setPeriod(next);
                  if (
                    next.year === period.year &&
                    next.continuing === period.continuing
                  )
                    scrollToFooter();
                }}
                lineup={lineup}
                onBack={() => {
                  setCollection(undefined);
                  requestAnimationFrame(() => seasonButton.current?.focus());
                }}
              />
            </>
          )}
          <RankingOptions
            selection={
              bySeason
                ? seasonSelection
                : chartSelection(collection, chartSize, chartResult(collection))
            }
            footerRef={footer}
            onChangeSize={(size) =>
              bySeason ? setSeasonSize(size) : setChartSize(Number(size))
            }
            onStart={(ranking, button) =>
              onStart(
                ranking,
                button,
                bySeason ? capitalize(period.season) : collection.label,
              )
            }
          />
        </div>
      )}
    </section>
  );
}
