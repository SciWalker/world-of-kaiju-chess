import { capybaraTheme } from "./capybara.js";
import { godzillaTheme } from "./godzilla.js";
import { kingKongTheme } from "./kingkong.js";

export const THEMES = [kingKongTheme, godzillaTheme, capybaraTheme];

export function getThemeById(themeId) {
  return THEMES.find((theme) => theme.id === themeId) || THEMES[0];
}
