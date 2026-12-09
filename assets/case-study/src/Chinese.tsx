import React from "react";
import { LocaleProvider } from "./Locale";
import { WealthReel } from "./Composition";
import { Cover } from "./Scenes";

export const WealthReelChinese: React.FC = () => (
  <LocaleProvider>
    <WealthReel />
  </LocaleProvider>
);
export const CoverChinese: React.FC = () => (
  <LocaleProvider>
    <Cover />
  </LocaleProvider>
);
