import { Composition, Still } from "remotion";
import { WealthReel } from "./Composition";
import { Cover } from "./Scenes";
import { WealthReelChinese, CoverChinese } from "./Chinese";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="WealthReel"
        component={WealthReel}
        durationInFrames={1068}
        fps={30}
        width={1080}
        height={1920}
      />
      <Still id="Cover" component={Cover} width={1080} height={1920} />
      <Composition
        id="WealthReelChinese"
        component={WealthReelChinese}
        durationInFrames={1068}
        fps={30}
        width={1080}
        height={1920}
      />
      <Still
        id="CoverChinese"
        component={CoverChinese}
        width={1080}
        height={1920}
      />
    </>
  );
};
