import { useLocale } from "./Locale";
import React from "react";
import {
  AbsoluteFill,
  Img,
  Interactive,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import {
  blue,
  red,
  ink,
  paper,
  clamp,
  ease,
  reveal,
  Label,
  Rule,
  Photo,
  Footage,
  Emoji,
  Burst,
} from "./Design";

export const SalaryMyth: React.FC = () => {
  const { t, dir, lang } = useLocale();

  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Label top={172} size={78} left={420}>
        {t("دخلك مرتفع")}
      </Label>
      <div
        style={{
          position: "absolute",
          top: 490,
          left: 74,
          right: 74,
          translate: `0 ${40 * (1 - reveal(f, 4))}px`,
          opacity: reveal(f, 4),
        }}
      >
        <Interactive.Div
          name="Salary headline"
          dir={dir}
          lang={lang}
          style={{
            fontSize: 112,
            fontWeight: 800,
            color: ink,
            textAlign: "center",
          }}
        >
          {t("راتب مرتفع")}
        </Interactive.Div>
        <div
          style={{
            fontSize: 190,
            fontWeight: 500,
            color: red,
            textAlign: "center",
            lineHeight: 1.2,
            scale: interpolate(f, [12, 20, 28], [0.3, 1.16, 1], {
              ...clamp,
              easing: ease,
            }),
          }}
        >
          ≠
        </div>
        <Interactive.Div
          name="Wealth headline"
          dir={dir}
          lang={lang}
          style={{
            fontSize: 150,
            fontWeight: 900,
            color: blue,
            textAlign: "center",
            lineHeight: 1.2,
          }}
        >
          {t("ثروة")}
        </Interactive.Div>
        <div style={{ marginTop: 12 }}>
          <Rule at={21} width={780} />
        </div>
      </div>
      <Footage src="income-counting" top={1100} height={340} opacity={0.82} />
      <Photo
        src="office-income"
        left={688}
        top={1170}
        width={260}
        height={290}
        angle={6}
        at={28}
      />
      <Emoji src="money-face" left={104} top={957} size={150} at={15} />
      <Burst at={20} />
    </AbsoluteFill>
  );
};

export const Lifestyle: React.FC = () => {
  const { t, dir } = useLocale();

  const f = useCurrentFrame();
  const g = interpolate(f, [0, 60], [0.25, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill>
      <Label top={166} size={76} left={410}>
        {t("كلما زاد راتبك")}
      </Label>
      <Label top={438} size={96}>
        {t("زادت مصاريفك")}
      </Label>
      <svg
        width={900}
        height={560}
        viewBox="0 0 900 560"
        style={{
          position: "absolute",
          left: 90,
          top: 620,
          overflow: "visible",
        }}
      >
        {[110, 210, 310, 410].map((y) => (
          <path
            key={y}
            d={`M0 ${y}H900`}
            stroke="#d5d3cc"
            strokeDasharray="5 12"
          />
        ))}
        <path d="M0 460H900" stroke={ink} strokeWidth={3} />
        <rect
          x={500}
          y={460 - 360 * g}
          width={180}
          height={360 * g}
          rx={16}
          fill={blue}
        />
        <rect
          x={220}
          y={460 - 348 * g}
          width={180}
          height={348 * g}
          rx={16}
          fill={red}
        />
        <path
          d="M735 360L735 110M710 135L735 110L760 135"
          stroke={blue}
          strokeWidth={10}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={400}
          strokeDashoffset={400 * (1 - reveal(f, 4, 40))}
        />
      </svg>
      <div
        dir={dir}
        style={{
          position: "absolute",
          top: 1110,
          left: 582,
          width: 180,
          textAlign: "center",
          fontSize: 44,
          fontWeight: 700,
          color: blue,
        }}
      >
        {t("الراتب")}
      </div>
      <div
        dir={dir}
        style={{
          position: "absolute",
          top: 1110,
          left: 300,
          width: 180,
          textAlign: "center",
          fontSize: 44,
          fontWeight: 700,
          color: red,
        }}
      >
        {t("المصاريف")}
      </div>
      {f < 128 ? (
        <>
          <Photo
            src="luxury-shopping"
            left={86}
            top={1230}
            width={335}
            height={270}
            at={30}
            angle={-5}
          />
          <div
            style={{
              position: "absolute",
              left: 480,
              top: 1240,
              width: 500,
              height: 270,
              overflow: "hidden",
              borderRadius: 14,
              rotate: "3deg",
              opacity: reveal(f, 38),
            }}
          >
            <Footage src="shopping-people" top={0} height={270} />
          </div>
        </>
      ) : (
        <>
          <Photo
            src="property-assets"
            left={86}
            top={1210}
            width={360}
            height={295}
            at={128}
            angle={-5}
          />
          <div
            dir={dir}
            style={{
              position: "absolute",
              left: 495,
              right: 85,
              top: 1280,
              fontSize: 67,
              fontWeight: 800,
              color: red,
              opacity: reveal(f, 128, 12),
            }}
          >
            {t("أصولك لا تزيد")}
          </div>
          <svg
            width={410}
            height={320}
            style={{ position: "absolute", left: 74, top: 1190 }}
          >
            <path
              d="M25 260L375 45"
              fill="none"
              stroke={red}
              strokeWidth={13}
              strokeLinecap="round"
              strokeDasharray={440}
              strokeDashoffset={440 * (1 - reveal(f, 134, 16))}
            />
          </svg>
        </>
      )}
    </AbsoluteFill>
  );
};

export const Balance: React.FC = () => {
  const { t, dir, lang } = useLocale();

  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Label top={167} size={82} left={430}>
        {t("الثروة الحقيقية")}
      </Label>
      <Label top={462} size={98} color={blue}>
        {f < 43 ? t("كم تحتفظ؟") : t("أصولك − ديونك")}
      </Label>
      {f < 43 ? (
        <Photo
          src="saving-growth"
          left={190}
          top={730}
          width={690}
          height={665}
          angle={-3}
          at={0}
        />
      ) : (
        <>
          <Photo
            src="property-assets"
            left={lang === "zh-CN" ? 94 : 566}
            top={805}
            width={365}
            height={465}
            angle={4}
            at={43}
            label={t("أصول")}
          />
          <Photo
            src="expenses-debt"
            left={lang === "zh-CN" ? 566 : 94}
            top={805}
            width={365}
            height={465}
            angle={-5}
            at={76}
            label={t("ديون")}
          />
          <div
            style={{
              position: "absolute",
              left: 478,
              top: 952,
              color: red,
              fontSize: 118,
              opacity: reveal(f, 76),
            }}
          >
            −
          </div>
          <div
            dir={dir}
            style={{
              position: "absolute",
              left: 80,
              right: 80,
              top: 1350,
              textAlign: "center",
              fontSize: 77,
              fontWeight: 800,
              color: blue,
              opacity: reveal(f, 88),
            }}
          >
            {t("صافي الثروة")}
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};

export const Growth: React.FC = () => {
  const { t, dir, lang } = useLocale();

  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Label top={165} size={80} left={420}>
        {t("دخله أقل")}
      </Label>
      <div
        style={{
          position: "absolute",
          top: 450,
          left: 74,
          right: 74,
          opacity: reveal(f, 4),
          translate: `0 ${40 * (1 - reveal(f, 4))}px`,
        }}
      >
        <Interactive.Div
          name="Saving and investing"
          dir={dir}
          lang={lang}
          style={{
            fontSize: 98,
            fontWeight: 850,
            color: ink,
            textAlign: "right",
          }}
        >
          {t("يدّخر")} <span style={{ color: blue }}>{t("ويستثمر")}</span>
        </Interactive.Div>
        <div style={{ position: "absolute", right: 0, top: 130 }}>
          <Rule at={13} width={650} />
        </div>
      </div>
      <Footage src="office-commute" top={704} height={710} opacity={0.14} />
      <div
        style={{
          position: "absolute",
          left: 86,
          top: 825,
          width: 908,
          height: 650,
        }}
      >
        <svg
          width={908}
          height={650}
          viewBox="0 0 908 650"
          style={{ overflow: "visible" }}
        >
          <path d="M0 590H908" stroke="#aaa99f" strokeWidth={2} />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect
              key={i}
              x={35 + i * 166}
              y={590 - (i + 1) * 100 * reveal(f, 15 + i * 10, 28)}
              width={138}
              height={(i + 1) * 100 * reveal(f, 15 + i * 10, 28)}
              rx={12}
              fill={i === 4 ? blue : `rgba(36,98,234,${0.18 + i * 0.13})`}
            />
          ))}
          <path
            d="M50 460C270 470 570 300 850 30M815 36L850 30L843 67"
            fill="none"
            stroke={blue}
            strokeWidth={9}
            strokeLinecap="round"
            strokeDasharray={1000}
            strokeDashoffset={1000 * (1 - reveal(f, 22, 50))}
          />
        </svg>
      </div>
      <div
        style={{
          position: "absolute",
          left: 570,
          top: 660,
          width: 450,
          height: 450,
          opacity: reveal(f, 18, 18),
          translate: `0 ${Math.sin(f / 20) * 8}px`,
        }}
      >
        <Img
          src={staticFile("assets/generated/wealth-seed.png")}
          style={{ width: "100%", height: "100%" }}
        />
      </div>
      <Photo
        src="investment-market"
        left={95}
        top={1190}
        width={275}
        height={290}
        angle={-6}
        at={27}
      />
      <Photo
        src="wealth-time"
        left={400}
        top={1310}
        width={280}
        height={205}
        angle={3}
        at={99}
      />
      <Emoji
        src="chart-increasing"
        left={84}
        top={lang === "zh-CN" ? 580 : 620}
        size={lang === "zh-CN" ? 105 : 135}
        at={24}
      />
      <div
        dir={dir}
        style={{
          position: "absolute",
          left: 80,
          top: 719,
          fontSize: 55,
          fontWeight: 700,
          color: blue,
          opacity: reveal(f, 96),
        }}
      >
        {t("بانتظام، ومع الوقت")}
      </div>
    </AbsoluteFill>
  );
};

export const WorkingMoney: React.FC = () => {
  const { t, dir, lang } = useLocale();

  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Label top={164} size={78} left={420}>
        {t("يعمل لصالحك")}
      </Label>
      <div
        style={{
          position: "absolute",
          top: 500,
          left: 90,
          right: 90,
          opacity: reveal(f),
          translate: `0 ${40 * (1 - reveal(f))}px`,
        }}
      >
        <Interactive.Div
          name="Comment wealth"
          dir={dir}
          lang={lang}
          style={{
            fontSize: 84,
            fontWeight: 800,
            textAlign: "center",
            color: ink,
          }}
        >
          {t("اكتب في التعليقات")}
        </Interactive.Div>
        <div
          style={{
            marginTop: 42,
            border: "4px solid #2462ea",
            borderRadius: 36,
            padding: "30px 50px",
            boxShadow: "12px 14px 0 #2462ea",
            backgroundColor: "#fff",
            rotate: "-3deg",
          }}
        >
          <Interactive.Div
            name="Wealth keyword"
            dir={dir}
            lang={lang}
            style={{
              fontSize: 152,
              fontWeight: 900,
              color: blue,
              textAlign: "center",
            }}
          >
            {t("ثروة")}
          </Interactive.Div>
        </div>
      </div>
      <Emoji src="speech-balloon" left={760} top={880} size={170} at={19} />
      <Footage src="budget-planning" top={1100} height={405} opacity={0.8} />
      <Photo
        src="financial-planning"
        left={105}
        top={1190}
        width={320}
        height={300}
        angle={-5}
        at={30}
      />
      <Burst at={25} top={780} />
    </AbsoluteFill>
  );
};

export const NetWorth: React.FC = () => {
  const { t, dir, lang } = useLocale();

  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Label top={165} size={79} left={420}>
        {t("صافي ثروتك")}
      </Label>
      <div
        style={{
          position: "absolute",
          left: 80,
          right: 80,
          top: 487,
          backgroundColor: "#fff",
          borderRadius: 22,
          border: "2px solid #d2d3cf",
          boxShadow: "0 20px 50px #1016101c",
          rotate: "-2deg",
          opacity: reveal(f),
          translate: `0 ${80 * (1 - reveal(f))}px`,
        }}
      >
        <div
          style={{
            height: 80,
            borderBottom: "2px solid #e2e3dc",
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "0 26px",
          }}
        >
          <div
            style={{
              width: 16,
              height: 16,
              borderRadius: 20,
              backgroundColor: red,
            }}
          />
          <div
            style={{
              width: 16,
              height: 16,
              borderRadius: 20,
              backgroundColor: "#e6c64d",
            }}
          />
          <div
            style={{
              width: 16,
              height: 16,
              borderRadius: 20,
              backgroundColor: "#80b97c",
            }}
          />
        </div>
        <div
          dir={dir}
          style={{
            padding: "34px 32px 14px",
            fontSize: 66,
            fontWeight: 800,
            color: ink,
          }}
        >
          {t("جدول صافي الثروة")}
        </div>
        <div style={{ padding: "8px 28px 36px" }}>
          <div
            dir={dir}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              height: 112,
              padding: "0 25px",
              borderBottom: "2px solid #e6e8e2",
              backgroundColor: "#edf2fe",
              fontSize: 56,
              fontWeight: 650,
              color: blue,
            }}
          >
            <span>{t("الأصول")}</span>
            <span>+</span>
          </div>
          <div
            dir={dir}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              height: 112,
              padding: "0 25px",
              borderBottom: "2px solid #e6e8e2",
              backgroundColor: "#fff0ec",
              fontSize: 56,
              fontWeight: 650,
              color: red,
              opacity: reveal(f, 10),
            }}
          >
            <span>{t("الديون")}</span>
            <span>−</span>
          </div>
          <div
            dir={dir}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              height: 130,
              padding: "0 25px",
              marginTop: 12,
              backgroundColor: blue,
              fontSize: 55,
              fontWeight: 750,
              color: "#fff",
              opacity: reveal(f, 22),
            }}
          >
            <span>{t("صافي الثروة")}</span>
            <span>=</span>
          </div>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 100,
          right: 100,
          top: 1195,
          opacity: reveal(f, 18),
        }}
      >
        <Interactive.Div
          name="Final call to action"
          dir={dir}
          lang={lang}
          style={{
            fontSize: 103,
            fontWeight: 850,
            textAlign: "center",
            color: ink,
          }}
        >
          {t("اكتب «")}
          <span style={{ color: blue }}>{t("ثروة")}</span>
          {t("»")}
        </Interactive.Div>
        <div style={{ margin: "5px auto", width: 720 }}>
          <Rule at={28} width={720} />
        </div>
      </div>
      <Emoji src="speech-balloon" left={775} top={1375} size={140} at={28} />
    </AbsoluteFill>
  );
};

export const FullscreenWords: React.FC<{
  mode: "hook" | "truth" | "question";
}> = ({ mode }) => {
  const { t, dir, lang } = useLocale();

  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 25 }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 1150,
          bottom: 0,
          background: "linear-gradient(0deg,#0a0b10ee,transparent)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 56,
          right: 56,
          top: mode === "hook" ? 1330 : 1310,
          backgroundColor: paper,
          borderRadius: 10,
          padding: "26px 25px 36px",
          rotate: mode === "question" ? "2deg" : "-2deg",
          boxShadow: "10px 13px 0 #2462ea",
          scale: interpolate(f, [0, 16], [0.88, 1], { ...clamp, easing: ease }),
        }}
      >
        {mode === "hook" ? (
          <Interactive.Div
            name="Opening hook"
            dir={dir}
            lang={lang}
            style={{
              fontSize: 112,
              fontWeight: 900,
              color: ink,
              textAlign: "center",
            }}
          >
            {t("راتبك")} <span style={{ color: blue }}>{t("مرتفع")}</span> ↑
          </Interactive.Div>
        ) : mode === "truth" ? (
          <Interactive.Div
            name="True wealth"
            dir={dir}
            lang={lang}
            style={{
              fontSize: 98,
              fontWeight: 850,
              color: ink,
              textAlign: "center",
            }}
          >
            {t("الثروة")} <span style={{ color: blue }}>{t("الحقيقية")}</span>
          </Interactive.Div>
        ) : (
          <Interactive.Div
            name="Key question"
            dir={dir}
            lang={lang}
            style={{
              fontSize: 126,
              fontWeight: 900,
              color: ink,
              textAlign: "center",
            }}
          >
            {t("كم")} <span style={{ color: blue }}>{t("يبقى؟")}</span>
          </Interactive.Div>
        )}
      </div>
    </AbsoluteFill>
  );
};

export const Cover: React.FC = () => {
  const { t, dir, lang, fontFamily } = useLocale();
  return (
    <AbsoluteFill style={{ fontFamily, backgroundColor: paper }}>
      <Img
        src={staticFile("assets/presenter/cover-source.jpg")}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(0deg,#111310df,transparent 65%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 44,
          right: 44,
          bottom: 215,
          backgroundColor: paper,
          padding: "40px 20px 60px",
          rotate: "-3deg",
          boxShadow: "15px 17px 0 #2462ea",
          borderRadius: 14,
        }}
      >
        <div
          dir={dir}
          lang={lang}
          style={{
            fontSize: 102,
            fontWeight: 900,
            textAlign: "center",
            color: ink,
          }}
        >
          {t("راتب مرتفع")}
        </div>
        <div
          style={{
            textAlign: "center",
            fontSize: 132,
            color: red,
            lineHeight: 1,
          }}
        >
          ≠
        </div>
        <div
          dir={dir}
          lang={lang}
          style={{
            fontSize: 172,
            fontWeight: 900,
            textAlign: "center",
            color: blue,
            lineHeight: 1.3,
          }}
        >
          {t("ثروة")}
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 810,
          top: 870,
          width: 190,
          height: 190,
          rotate: "12deg",
        }}
      >
        <Img
          src={staticFile("assets/generated/wealth-seed.png")}
          style={{ width: "100%", height: "100%" }}
        />
      </div>
    </AbsoluteFill>
  );
};
