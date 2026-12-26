import type { FC } from "react";
import { type Params as Props, useService } from "./service";

/** 盤面の霧。階に着いた直後は闇に沈め、足元から周りへ明るくしていく。描く物はない */
export const Arrival: FC<Props> = () => {
  useService();

  return null;
};
