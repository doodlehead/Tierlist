import { Alert, Button } from "@mui/material";
import type { UseQueryResult } from "@tanstack/react-query";
import { core } from "zod/mini";

interface Props {
  query: UseQueryResult;
  message: string;
}

// Stays hidden while earlier results are still on screen.
export default function QueryError({ query, message }: Props) {
  if (!query.isError || query.data) return null;
  return (
    <Alert
      severity="error"
      action={<Button onClick={() => query.refetch()}>Retry</Button>}
    >
      {query.error instanceof core.$ZodError
        ? "The provider returned unexpected data. Please try again later."
        : message}
    </Alert>
  );
}
