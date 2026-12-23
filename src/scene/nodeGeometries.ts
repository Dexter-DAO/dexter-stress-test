import * as THREE from "three";
import type { SectorId, YearlyFrame } from "../engine/types";
import type { Brand, BrandAtlas } from "./brandAtlas";
import { BuildingActor, Parts, type Finishes } from "./fabrication";
import { LAYOUT } from "./layout";
import { buildChips, buildLabs } from "./silicon";
import { buildHyperscalers } from "./hyperscalers";
import { buildCompute, buildGrid } from "./infrastructure";
import { buildBanks, buildInsurers } from "./finance";

const builders = {
  frontier_labs: buildLabs,
  chipmakers_oems: buildChips,
  oracle_and_hyperscalers: buildHyperscalers,
  neoclouds_developers: buildCompute,
  insurers_private_credit_spvs: buildInsurers,
  banks_bhc: buildBanks,
  ratepayers_public: buildGrid,
};

export class District {
  readonly group = new THREE.Group();
  readonly actors: BuildingActor[] = [];
  private readonly rigid = new Parts();

  constructor(readonly id: SectorId, readonly m: Finishes, private readonly atlas: BrandAtlas) {
    const { x, z } = LAYOUT[id];
    this.group.name = id;
    this.group.position.set(x, 0, z);
    builders[id](this);
    this.rigid.mount(this.group);
  }

  actor(name: string, x: number, z: number, w: number, d: number, h: number) {
    const actor = new BuildingActor(name, this.group, this.rigid, this.m, x, z, w, d, h);
    this.actors.push(actor);
    return actor;
  }

  plate(name: Brand, x: number, z: number, w = 2.15) {
    const origin = this.group.position;
    this.atlas.plate(this.rigid.at(-origin.x, -origin.z), this.m, name, origin.x + x, origin.z + z, w);
  }

  decal(name: Parameters<BrandAtlas["decal"]>[0], x: number, y: number, z: number, w: number, h: number) {
    this.atlas.decal(name, this.group.position.x + x, y, this.group.position.z + z, w, h);
  }

  setFrame(frame: YearlyFrame) {
    for (const actor of this.actors) actor.setFrame(frame);
  }

  tick(alpha: number) {
    let moving = false;
    for (const actor of this.actors) if (actor.tick(alpha)) moving = true;
    return moving;
  }
}
