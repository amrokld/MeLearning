export const productName = "MeLearning";
export const courseCache = productName + "-course-v1";
// Early installs omitted the last n. Only persistent browser storage uses this alias.
export const previousStorageKey = productName.replace(/ng$/, "g");
