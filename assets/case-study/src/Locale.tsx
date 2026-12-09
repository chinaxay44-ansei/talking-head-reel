import React, { createContext, useContext } from "react";
import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const chineseCopy: Record<string, string> = {
  "دخلك مرتفع": "你的收入很高",
  "راتب مرتفع": "高工资",
  ثروة: "财富",
  "كلما زاد راتبك": "工资越涨",
  "زادت مصاريفك": "开支也越高",
  الراتب: "工资",
  المصاريف: "开支",
  "أصولك لا تزيد": "资产却没增加",
  "الثروة الحقيقية": "真正的财富",
  "كم تحتفظ؟": "能留下多少？",
  "أصولك − ديونك": "资产 − 负债",
  أصول: "资产",
  ديون: "负债",
  "صافي الثروة": "净资产",
  "دخله أقل": "收入更低",
  يدّخر: "储蓄",
  ويستثمر: "并投资",
  "بانتظام، ومع الوقت": "坚持积累，交给时间",
  "يعمل لصالحك": "让钱为你工作",
  "اكتب في التعليقات": "在评论区写下",
  "صافي ثروتك": "你的净资产",
  "جدول صافي الثروة": "净资产计算表",
  الأصول: "资产",
  الديون: "负债",
  "اكتب «": "写下“",
  "»": "”",
  راتبك: "你的工资",
  مرتفع: "很高",
  الثروة: "真正的",
  الحقيقية: "财富",
  كم: "能留下",
  "يبقى؟": "多少？",
};

loadFont({
  family: "ChineseSans",
  url: staticFile("assets/fonts/ChineseSans-Regular.ttf"),
  weight: "400 600",
});
loadFont({
  family: "ChineseSans",
  url: staticFile("assets/fonts/ChineseSans-Bold.ttf"),
  weight: "601 900",
});

const Locale = createContext<"ar" | "zh">("ar");
export const LocaleProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => <Locale.Provider value="zh">{children}</Locale.Provider>;
export const useLocale = () => {
  const chinese = useContext(Locale) === "zh";
  return {
    chinese,
    dir: chinese ? ("ltr" as const) : ("rtl" as const),
    lang: chinese ? "zh-CN" : "ar",
    fontFamily: chinese ? "ChineseSans" : "Alexandria",
    t: (text: string) => {
      if (!chinese) return text;
      if (chineseCopy[text] !== undefined) return chineseCopy[text];
      if (/[\u0600-\u06ff]/.test(text))
        throw new Error(`Missing Chinese copy: ${text}`);
      return text;
    },
  };
};
