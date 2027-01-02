import type { FC } from "react";
import { ShortcutPicker } from "../../../../components/shortcut-picker";
import { type Params as Props, useService } from "./service";

/** ショートカットの枠に登録する一覧（持っている矢・杖と覚えた技） */
export const Picker: FC<Props> = (props) => {
  const s = useService(props);

  return (
    <ShortcutPicker
      title={s.title}
      icons={s.icons}
      names={s.names}
      notes={s.notes}
      hint={s.hint}
      current={s.current}
      clearNote={s.clearNote}
      tip={s.tip}
      onChoose={s.handleChoose}
      onClear={s.handleClear}
      onClose={s.handleClose}
    />
  );
};
