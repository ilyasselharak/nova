import {
  AirVent, Blend, CakeSlice, ChefHat, Coffee, CookingPot, Droplet, Fan, Flame, FlameKindling, Heater, House, Microwave, Package, Plug,
  Refrigerator, Sandwich, Shirt, ShowerHead, Snowflake, Soup, Thermometer, Tv, Utensils, WashingMachine, Wheat, Wind, Zap, type LucideIcon,
} from "lucide-react";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  refrigerator: Refrigerator,
  "washing-machine": WashingMachine,
  microwave: Microwave,
  "air-vent": AirVent,
  tv: Tv,
  "cooking-pot": CookingPot,
  fan: Fan,
  coffee: Coffee,
  flame: Flame,
  blend: Blend,
  snowflake: Snowflake,
  heater: Heater,
  utensils: Utensils,
  wind: Wind,
  zap: Zap,
  package: Package,
  "chef-hat": ChefHat,
  thermometer: Thermometer,
  blender: Blend,
  droplet: Droplet,
  shirt: Shirt,
  "cake-slice": CakeSlice,
  wheat: Wheat,
  sandwich: Sandwich,
  "flame-kindling": FlameKindling,
  soup: Soup,
  plug: Plug,
  "shower-head": ShowerHead,
  house: House,
};

export function CategoryIcon({ name, className }: { name?: string | null; className?: string }) {
  const Icon = (name && CATEGORY_ICONS[name]) || Package;
  return <Icon className={className} aria-hidden />;
}
