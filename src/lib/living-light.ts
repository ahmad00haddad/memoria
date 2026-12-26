// The light in Halesse's doors follows the hour in Amman (UTC+3 all year). Colours and lengths live in styles.css.
export type Light = "dawn" | "day" | "dusk" | "night";

export function lightNow(at = new Date()): Light {
  const h = (at.getUTCHours() + 3) % 24;
  return h >= 5 && h < 9 ? "dawn" : h >= 9 && h < 16 ? "day" : h >= 16 && h < 19 ? "dusk" : "night";
}

/** Keeps the page's light honest while it stays open. `?light=dusk` holds one hour, for pictures. */
export function followLight() {
  const held = new URLSearchParams(location.search).get("light");
  const set = () => {
    document.documentElement.dataset.light = held && /^(dawn|day|dusk|night)$/.test(held) ? held : lightNow();
  };
  set();
  const t = setInterval(set, 60_000);
  return () => clearInterval(t);
}
