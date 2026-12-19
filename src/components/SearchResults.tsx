import { FC } from "react";
import styles from "./SearchResults.module.css";
import { ResultItem } from "../utils/common";

interface Props {
  data: ResultItem[];
  onSelect: (id: number) => void;
}

const SearchResults: FC<Props> = ({ data, onSelect }) => {
  const renderItem = (item: ResultItem) => {
    return (
      <div
        className={styles.panel}
        key={item.id}
        onClick={() => onSelect(item.id)}
      >
        <div className={styles.title}>{item.label}</div>
        <img alt={item.label} src={item.imageUrl} className={styles.image} />
      </div>
    );
  };

  return <div className={styles.root}>{data.map(renderItem)}</div>;
};

export default SearchResults;
