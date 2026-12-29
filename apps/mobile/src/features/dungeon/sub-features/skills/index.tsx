import type { FC } from "react";
import { Skills as SkillsPanel } from "../../components/skills";
import { type Params as Props, useService } from "./service";

/** 技の画面。押した技を満腹度を使って使う */
export const Skills: FC<Props> = (props) => {
  const { handleUse, handleClose, ...view } = useService(props);

  return <SkillsPanel {...view} onUse={handleUse} onClose={handleClose} />;
};
