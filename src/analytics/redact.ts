// Applies a change to every piece of text inside a value.
function changeText<T>(value: T, change: (text: string) => string): T;
function changeText(value: unknown, change: (text: string) => string): unknown {
  if (typeof value === "string") return change(value);
  if (Array.isArray(value))
    return value.map((item) => changeText(item, change));
  if (value && Object.getPrototypeOf(value) === Object.prototype)
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        changeText(item, change),
      ]),
    );
  return value;
}

// A shared link holds someone's whole ranking in its query, and a request can
// hold what they typed, so only plain addresses may leave the browser.
export const withoutQueries = <T>(value: T) =>
  changeText(value, (text) =>
    text.replace(/((?:https?:|^|\W)\/[^\s?#"'`]*)[?#][^\s"'`]*/g, "$1"),
  );

// Browsers quote the data that failed in some messages, such as the name of a
// save that didn't fit. Names from the code, such as 'items', are safe to keep.
// The rest goes up to the last quote, since the data can hold quotes too.
export const withoutQuotes = <T>(value: T) =>
  changeText(value, (text) =>
    text
      .replace(/"[^]*"/, '"…"')
      .replace(/`[^]*`/, "`…`")
      .replace(/'[\w$]+'|'[^]*'/g, (quote) =>
        /^'[\w$]+'$/.test(quote) ? quote : "'…'",
      ),
  );
