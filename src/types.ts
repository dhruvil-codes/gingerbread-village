export type WeatherMode = 'day' | 'night' | 'blizzard';

export type HouseId =
  | 'bakery'
  | 'cocoa-inn'
  | 'candy-shop'
  | 'clock-tower'
  | 'post-office';

export interface HouseMetadata {
  id: HouseId;
  name: string;
  villager: string;
  role: string;
  note: string;
  treat: string;
  chimeIndex: number;
  /** Approximate horizontal anchor % across the 1440px village canvas */
  anchorX: number;
}

export const HOUSES: HouseMetadata[] = [
  {
    id: 'bakery',
    name: 'Sugarplum Bakery',
    villager: 'Pippa Crumble',
    role: 'Head Gingerbread Baker',
    note: 'Fresh molasses loaves are cooling by the frosted sill! Follow the smell of clove and brown sugar whenever your mittens get chilly.',
    treat: 'Warm Molasses Star',
    chimeIndex: 0,
    anchorX: 15,
  },
  {
    id: 'cocoa-inn',
    name: 'Peppermint Cocoa Inn',
    villager: 'Barnaby Whisk',
    role: 'Innkeeper & Marshmallow Roaster',
    note: 'Our kettle never sleeps on winter nights. Pull up a wafer stool by the hearth — extra whipped cream and crushed peppermint are always on the house.',
    treat: 'Spiced Peppermint Cocoa',
    chimeIndex: 1,
    anchorX: 33,
  },
  {
    id: 'clock-tower',
    name: 'Gingerbread Bell Tower',
    villager: 'Toby Tinsel',
    role: 'Village Timekeeper',
    note: 'The peppermint hands strike every cozy hour with a butterscotch chime. Tonight the icing gears are turning smoothly beneath the winter stars.',
    treat: 'Butterscotch Bell Drop',
    chimeIndex: 2,
    anchorX: 50,
  },
  {
    id: 'candy-shop',
    name: 'Lollipop Sweet Shoppe',
    villager: 'Clara Gumdrop',
    role: 'Confectioner',
    note: 'We spun a brand-new batch of ruby gumdrops and spun-sugar snowflakes this morning. Peek through the peppermint window to spot the golden jar!',
    treat: 'Ruby Gumdrop Ribbon',
    chimeIndex: 3,
    anchorX: 68,
  },
  {
    id: 'post-office',
    name: 'North Star Post Cottage',
    villager: 'Milo Frost',
    role: 'Snowflake Courier',
    note: 'Every warm wish tied with candy-cane twine leaves on the midnight sleigh. Tap our lantern anytime you want to send cheer across the drifts.',
    treat: 'Cinnamon Wafer Seal',
    chimeIndex: 4,
    anchorX: 85,
  },
];

export const INITIAL_LIT_STATE: Record<HouseId, boolean> = {
  bakery: true,
  'cocoa-inn': false,
  'clock-tower': true,
  'candy-shop': false,
  'post-office': false,
};
