"use client";

import type { WorldResult } from "../lib/types";
import WorldCard from "./WorldCard";

interface Props {
  worlds: WorldResult[];
}

export default function WorldGrid({ worlds }: Props) {
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      {worlds.map((world, i) => (
        <WorldCard key={world.config.world_id || i} world={world} index={i} />
      ))}
    </div>
  );
}
