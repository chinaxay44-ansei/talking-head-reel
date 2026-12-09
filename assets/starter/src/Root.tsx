import { Composition, Still } from "remotion";
import projectJson from "../project.json";
import { Cover, Reel } from "./Video";
import { validateProject } from "./types";
import type { Project } from "./types";
const project = projectJson as Project;

export const RemotionRoot = () => (
  <>
    <Composition
      id="Reel"
      component={Reel}
      width={1080}
      height={1920}
      fps={project.fps}
      durationInFrames={Math.max(
        1,
        Math.ceil(project.durationSeconds * project.fps),
      )}
      defaultProps={{ project }}
      calculateMetadata={({ props }) => {
        validateProject(props.project);
        return {
          width: 1080,
          height: 1920,
          fps: props.project.fps,
          durationInFrames: Math.ceil(
            props.project.durationSeconds * props.project.fps,
          ),
        };
      }}
    />
    <Still
      id="Cover"
      component={Cover}
      width={1080}
      height={1920}
      defaultProps={{ project }}
    />
  </>
);
