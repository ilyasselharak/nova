import { describe, expect, it } from "vitest";
import { cleanSpecs, formatSpec, parseSpecs } from "../convex/lib/specs";

const p = (name: string, categorySlug: string, specs?: { label: string; value: string }[]) => parseSpecs({ name, categorySlug, specs });

describe("parseSpecs: figures written in the name", () => {
  it("reads fridge litres and the energy class", () => {
    expect(p("Réfrigérateur ALASKA ALKRFG-26 260L Inox – Grande Capacité", "refrigerateurs")).toEqual({ capacityL: 260 });
    expect(p("Réfrigérateur Génial 2 Portes 138 Litres GRF-240DHS – Silver Classe A", "refrigerateurs")).toEqual({ capacityL: 138, energyClass: "A" });
    expect(p("Réfrigérateurs combiné | I 333 L | Door Cooling™", "refrigerateurs").capacityL).toBe(333);
    expect(p("Mini Réfrigérateur ROCH 85L Double Porte Silver – RFR-110D-B", "refrigerateurs").capacityL).toBe(85);
  });
  it("reads washing loads, decimals and semi-automatic", () => {
    expect(p("Machine à laver semi-automatique HÜST 7,5 kg simple bac – Blanc et Gris", "machines-a-laver")).toEqual({ loadKg: 7.5, automatic: false });
    expect(p("Machine à laver automatique ALASKA 12kg – Chargement par le haut – Gris", "machines-a-laver")).toEqual({ loadKg: 12, automatic: true });
    expect(p("DAIKO Machine à laver A+++ Chargement par le haut", "machines-a-laver")).toEqual({ energyClass: "A+++" });
    expect(p("MACHINE A LAVER CANDY 8kg smart inverter A+++", "machines-a-laver")).toEqual({ loadKg: 8, energyClass: "A+++", inverter: true });
  });
  it("reads BTU in every common spelling, and reversible air conditioners", () => {
    expect(p("Climatiseur Split Mural Smart Inverter 12000 BTU - Refroidissement et chauffage", "climatiseurs")).toEqual({ btu: 12000, climate: "froid-chaud", inverter: true, smart: true });
    expect(p("INVERTER 9K BTU JETCOOL", "climatiseurs").btu).toBe(9000);
    expect(p("INVERTER WIFI AI 12BTU", "climatiseurs").btu).toBe(12000);
    expect(p("Climatiseur 18 000 BTU", "climatiseurs")).toEqual({ btu: 18000, climate: "froid" });
  });
  it("reads screen inches but never model codes", () => {
    expect(p("Smart TV ITEL 50 Pouces QLED 4K UHD L5060N – Wi-Fi et Bluetooth", "televiseurs")).toEqual({ screenIn: 50, resolution: "4K", smart: true });
    expect(p('Google TV 32" Smart HD DAIKO GLED32AQ83DK', "televiseurs")).toEqual({ screenIn: 32, resolution: "HD", smart: true });
    expect(p("Samsung 32″ T5300 FHD Smart TV", "televiseurs").screenIn).toBe(32);
    expect(p("Xiaomi TV A 50 2026", "televiseurs").screenIn).toBeUndefined();
  });
  it("reads burners and width of hobs", () => {
    expect(p("Plaque de cuisson à gaz encastrable inox 5 feux 90cm - allumage électrique", "plaques-de-cuisson")).toEqual({ burners: 5, widthCm: 90, fuel: "gaz" });
    expect(p("Réchaud à gaz Venezia 4 feux Inox avec couvercle", "plaques-de-cuisson")).toEqual({ burners: 4, fuel: "gaz" });
  });
  it("splits gas flow and electric tank for water heaters", () => {
    expect(p("Chauffe-Eau à Gaz KOLN 6 Litres", "chauffe-eau")).toEqual({ fuel: "gaz", flowLmin: 6 });
    expect(p("Chauffe-Eau Électrique BOSCH CBE50 50L – Vertical 1500W", "chauffe-eau")).toEqual({ fuel: "electrique", capacityL: 50, powerW: 1500 });
  });
  it("reads couverts, heater watts (the highest) and oven fan", () => {
    expect(p("Lave-vaisselle SINKEN 12 couverts Silver A++ – SDW2600XA", "lave-vaisselle")).toEqual({ placeSettings: 12, energyClass: "A++" });
    expect(p("Chauffage Pliable TEFFO 2 en 1 Gaz 4200W et Électrique 1200W – SW310-UQ", "chauffages")).toEqual({ powerW: 4200, climate: "chaud", fuel: "mixte" });
    expect(p("Four électrique DeHäuse 70L 2200W Turbo avec ventilateur", "fours")).toEqual({ capacityL: 70, powerW: 2200, fan: true });
  });
  it("only reads what makes sense for the category", () => {
    // A mill's kilo is not a washing load; a fan's inches are not a screen.
    expect(p("Moulin à épices et céréales LUXUS 1 kg 2800 W Inox", "moulins")).toEqual({ powerW: 2800 });
    expect(p("Ventilateur sur pied en chrome 16”", "ventilateurs")).toEqual({});
  });
  it("leaves unknown specs empty", () => {
    expect(p("Réfrigérateur Alaska Silver", "refrigerateurs")).toEqual({});
  });
  it("falls back to labelled spec lines", () => {
    expect(p("Réfrigérateur LG", "refrigerateurs", [{ label: "Capacité totale", value: "450 L" }, { label: "Classe énergétique", value: "A+" }])).toEqual({ capacityL: 450, energyClass: "A+" });
  });
});

describe("cleanSpecs and formatSpec", () => {
  it("keeps only valid values", () => {
    expect(cleanSpecs({ capacityL: "260", btu: 3, energyClass: "Z", fuel: "gaz", smart: "yes", inverter: true, hack: 1 })).toEqual({ capacityL: 260, fuel: "gaz", inverter: true });
  });
  it("formats in both languages", () => {
    expect(formatSpec("btu", { btu: 12000 }, "fr")).toBe("12\u00a0000 BTU");
    expect(formatSpec("capacityL", { capacityL: 450 }, "ar")).toBe("450 لتر");
    expect(formatSpec("loadKg", { loadKg: 7.5 }, "fr")).toBe("7,5 kg");
    expect(formatSpec("capacityL", {}, "fr")).toBe("");
  });
});
