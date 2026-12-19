import { FC } from "react";
import { makeStyles, createStyles } from "@mui/styles";
import { ResultItem } from "../utils/common";

const mobileItemWidth = 100;
const useStyles = makeStyles(() =>
  createStyles({
    root: {
      display: "grid",
      gridGap: "5px",
      gridTemplateColumns: `repeat(auto-fill, minmax(${mobileItemWidth}px, 1fr))`,
    },
    panel: {
      borderRadius: 3,
      backgroundColor: "var(--darker-grey)",
      "&:hover": {
        outline: "2px solid var(--lighter-grey)",
        cursor: "pointer",
      },
    },
    panel__title: {
      fontSize: 14,
      fontWeight: 500,
      display: "block",
      padding: "8px",
    },
    panel__image: {
      maxWidth: mobileItemWidth,
      height: "auto",
    },
    "@media only screen and (min-width: 768px)": {
      root: {
        gridGap: "20px",
        gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
      },
      panel__title: { fontSize: 18 },
      panel__image: { maxWidth: 200 },
    },
  })
);

interface Props {
  data: ResultItem[];
  loading: boolean;
  onSelect: (id: number) => void;
}

const SearchResults: FC<Props> = ({ data, loading, onSelect }) => {
  const classes = useStyles();

  const renderItem = (item: ResultItem): JSX.Element => {
    return (
      <div
        className={classes.panel}
        key={item.id}
        onClick={() => onSelect(item.id)}
      >
        <div className={classes.panel__title}>{item.label}</div>
        <img
          alt={item.label}
          src={item.imageUrl}
          className={classes.panel__image}
        />
      </div>
    );
  };

  return loading ? null : (
    <div className={classes.root}>{data.map(renderItem)}</div>
  );
};

export default SearchResults;
