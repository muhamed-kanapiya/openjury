// English first; Russian on request. The choice is remembered when the browser allows it.
let saved; try { saved = localStorage.getItem("oj-lang"); } catch {}
export let lang = new URLSearchParams(location.search).get("lang") ?? saved;
if (lang !== "ru") lang = "en";
export const toggle = () => { lang = lang === "en" ? "ru" : "en"; try { localStorage.setItem("oj-lang", lang); } catch {} return lang; };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
