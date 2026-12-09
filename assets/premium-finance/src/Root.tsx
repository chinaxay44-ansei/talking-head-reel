import { Composition, Still } from "remotion";
import projectJson from "../project.json";
import { Cover, Reel } from "./Reel";
import { validateProject } from "./types";
import type { Project } from "./types";

const project = projectJson as unknown as Project;

/** One Reel-<locale> and Cover-<locale> per configured locale; same timeline, separate text. */
export const RemotionRoot = () => (
  <>
    {Object.keys(project.locales).map((locale) => (
      <Composition
        key={`reel-${locale}`}
        id={`Reel-${locale}`}
        component={Reel}
        width={1080}
        height={1920}
        fps={project.fps}
        durationInFrames={Math.max(1, Math.ceil(project.durationSeconds * project.fps))}
        defaultProps={{ project, locale }}
        calculateMetadata={({ props }) => {
          validateProject(props.project);
          return { durationInFrames: Math.ceil(props.project.durationSeconds * props.project.fps), fps: props.project.fps };
        }}
      />
    ))}
    {Object.keys(project.locales).map((locale) => (
      <Still key={`cover-${locale}`} id={`Cover-${locale}`} component={Cover} width={1080} height={1920} defaultProps={{ project, locale }} />
    ))}
  </>
);
