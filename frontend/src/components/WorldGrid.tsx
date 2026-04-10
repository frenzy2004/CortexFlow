"use client";

import type { WorldDisplayMode, WorldResult } from "../lib/types";
import WorldCard from "./WorldCard";

interface Props {
  worlds: WorldResult[];
  mode: WorldDisplayMode;
}

export default function WorldGrid({ worlds, mode }: Props) {
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      {worlds.map((world, i) => (
        <WorldCard key={world.config.world_id || i} world={world} index={i} mode={mode} />
      ))}
    </div>
  );
}
