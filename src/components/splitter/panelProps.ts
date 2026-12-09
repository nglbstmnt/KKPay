import type { Dispatch } from "react";
import type { SplitAction } from "@/lib/split/splitReducer";
import type { Breakdown, SplitState } from "@/lib/split/types";

/** Props shared by the three splitter panels: current state, its breakdown and the reducer dispatch. */
export interface SplitterPanelProps {
  state: SplitState;
  breakdown: Breakdown;
  dispatch: Dispatch<SplitAction>;
}
