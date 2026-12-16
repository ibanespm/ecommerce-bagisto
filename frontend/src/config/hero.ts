import { heroui } from "@heroui/react";

const brand = {
  50: "#eeebff", 100: "#dcd6ff", 200: "#bfb5fb", 300: "#a99cf7", 400: "#8b79f2",
  500: "#5b44ea", 600: "#4430c9", 700: "#3a2da6", 800: "#2a2077", 900: "#160f45",
  DEFAULT: "#5b44ea", foreground: "#ffffff",
};

export default heroui({
  themes: {
    light: { colors: { primary: brand, focus: "#5b44ea" } },
    dark: { colors: { primary: brand, focus: "#8b79f2" } },
  },
});
