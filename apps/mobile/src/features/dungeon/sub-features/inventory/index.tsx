import type { FC } from "react";
import { GearSlot } from "../../components/gear-slot";
import { Inventory as InventoryPanel } from "../../components/inventory";
import { type Params as Props, useService } from "./service";

/**
 * 持ち物の画面。上に装備している武器・盾の強さと傷み、下に道具の一覧を出す。
 * 選んだ物を使う・投げる・置く・交換する・拾う、名前を付ける。持ち物を種類ごとに並べ替える
 */
export const Inventory: FC<Props> = (props) => {
  const { handleSelect, handleAction, handleSort, gear, ...view } =
    useService(props);

  return (
    <InventoryPanel
      {...view}
      onSelect={handleSelect}
      onAction={handleAction}
      onSort={handleSort}
    >
      {gear.map((g) => (
        <GearSlot key={g.label} {...g} />
      ))}
    </InventoryPanel>
  );
};
