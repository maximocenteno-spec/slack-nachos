import FloatingRunner from "./FloatingRunner/FloatingRunner";
import { useRunnerModel } from "./useRunnerModel";

export type RunnerVariant = "default" | "presenter";

export interface RunnerProps {
  preview: number | null;
  onPreview: (index: number | null) => void;
  variant?: RunnerVariant;
}

const Runner = ({ preview, onPreview, variant = "default" }: RunnerProps) => {
  const presenter = variant === "presenter";
  const model = useRunnerModel({ preview, onPreview, presenter });
  if (!model) return null;

  return <FloatingRunner model={model} presenter={presenter} />;
};

export default Runner;
