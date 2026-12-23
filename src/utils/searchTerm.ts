import { SearchType } from "./common";

// Says why a title can't be searched for, or returns nothing when it can.
export function searchProblem(type: SearchType, term: string) {
  if (term.trim().length < 2) return "Enter at least two characters to search.";
  if (type === SearchType.Game && /["\\\p{Cc}]/u.test(term))
    return "Remove double quotes, backslashes or control characters to search games.";
}
