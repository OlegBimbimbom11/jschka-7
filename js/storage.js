export function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

export function readFromStorage(key) {
  let text;
  try {
    text = localStorage.getItem(key);
  } catch (error) {
    return { status: "broken", value: null };
  }
  if (text === null) {
    return { status: "empty", value: null };
  }
  try {
    return { status: "ok", value: JSON.parse(text) };
  } catch (error) {
    return { status: "broken", value: null };
  }
}
