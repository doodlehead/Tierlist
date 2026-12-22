import { ViewTransition, type ReactNode } from "react";

interface Props {
  // Unique on the page. The tray takes the name of whatever opened its board.
  name?: string;
  children: ReactNode;
}

// Pairs the chosen cover or collection with the unranked tray, so one grows into
// the other when a board opens or closes. App.css holds the timing.
export default function PickedTransition({ name, children }: Props) {
  return (
    <ViewTransition
      name={name && `picked-${name}`}
      share="picked"
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
