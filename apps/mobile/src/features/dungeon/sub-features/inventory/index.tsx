import type { FC } from "react";
import { Inventory as InventoryPanel } from "../../components/inventory";
import { type Params as Props, useService } from "./service";

/** 持ち物の画面。選んだ物を使う・投げる・置く・交換する・拾う、名前を付ける */
export const Inventory: FC<Props> = (props) => {
  const { handleSelect, handleAction, ...view } = useService(props);

  return (
    <InventoryPanel {...view} onSelect={handleSelect} onAction={handleAction} />
  );
};
