import type { BihRegion } from '@/types/database';

export type RegionKey = BihRegion;

export interface BihRegionOption {
  readonly key: RegionKey;
  readonly cities: readonly string[];
}

export const BIH_REGIONS: readonly BihRegionOption[] = [
  {
    key: 'una_sana',
    cities: [
      'Bihać',
      'Bosanska Krupa',
      'Bosanski Petrovac',
      'Bužim',
      'Cazin',
      'Ključ',
      'Sanski Most',
      'Velika Kladuša',
    ],
  },
  {
    key: 'posavina',
    cities: ['Domaljevac-Šamac', 'Odžak', 'Orašje'],
  },
  {
    key: 'tuzla',
    cities: [
      'Banovići',
      'Čelić',
      'Doboj Istok',
      'Gračanica',
      'Gradačac',
      'Kalesija',
      'Kladanj',
      'Lukavac',
      'Sapna',
      'Srebrenik',
      'Teočak',
      'Tuzla',
      'Živinice',
    ],
  },
  {
    key: 'zenica_doboj',
    cities: [
      'Breza',
      'Doboj Jug',
      'Kakanj',
      'Maglaj',
      'Olovo',
      'Tešanj',
      'Usora',
      'Vareš',
      'Visoko',
      'Zavidovići',
      'Zenica',
      'Žepče',
    ],
  },
  {
    key: 'bosnian_podrinje',
    cities: ['Foča-Ustikolina', 'Goražde', 'Pale-Prača'],
  },
  {
    key: 'central_bosnia',
    cities: [
      'Bugojno',
      'Busovača',
      'Dobretići',
      'Donji Vakuf',
      'Fojnica',
      'Gornji Vakuf-Uskoplje',
      'Jajce',
      'Kiseljak',
      'Kreševo',
      'Novi Travnik',
      'Travnik',
      'Vitez',
    ],
  },
  {
    key: 'herzegovina_neretva',
    cities: [
      'Čapljina',
      'Čitluk',
      'Jablanica',
      'Konjic',
      'Mostar',
      'Neum',
      'Prozor-Rama',
      'Ravno',
      'Stolac',
    ],
  },
  {
    key: 'west_herzegovina',
    cities: ['Grude', 'Ljubuški', 'Posušje', 'Široki Brijeg'],
  },
  {
    key: 'sarajevo',
    cities: [
      'Centar',
      'Hadžići',
      'Ilidža',
      'Ilijaš',
      'Novi Grad',
      'Novo Sarajevo',
      'Stari Grad',
      'Trnovo',
      'Vogošća',
    ],
  },
  {
    key: 'canton_10',
    cities: [
      'Bosansko Grahovo',
      'Drvar',
      'Glamoč',
      'Kupres',
      'Livno',
      'Tomislavgrad',
    ],
  },
  {
    key: 'republika_srpska',
    cities: [
      'Banja Luka',
      'Bijeljina',
      'Bileća',
      'Brod',
      'Čelinac',
      'Derventa',
      'Doboj',
      'Foča',
      'Gacko',
      'Gradiška',
      'Istočna Ilidža',
      'Istočno Novo Sarajevo',
      'Istočno Sarajevo',
      'Kotor Varoš',
      'Kozarska Dubica',
      'Laktaši',
      'Lopare',
      'Modriča',
      'Mrkonjić Grad',
      'Nevesinje',
      'Novi Grad (RS)',
      'Pale',
      'Prijedor',
      'Prnjavor',
      'Rogatica',
      'Šamac',
      'Šipovo',
      'Sokolac',
      'Srbac',
      'Srebrenica',
      'Teslić',
      'Trebinje',
      'Ugljevik',
      'Višegrad',
      'Vlasenica',
      'Zvornik',
    ],
  },
  {
    key: 'brcko_district',
    cities: ['Brčko'],
  },
] as const;

const REGION_MAP: Readonly<Record<RegionKey, readonly string[]>> = BIH_REGIONS.reduce(
  (acc, item) => {
    acc[item.key] = item.cities;
    return acc;
  },
  {} as Record<RegionKey, readonly string[]>,
);

export function isValidBihRegion(value: string): value is RegionKey {
  return Object.prototype.hasOwnProperty.call(REGION_MAP, value);
}

export function getCitiesByRegion(region: RegionKey | '' | null | undefined): readonly string[] {
  if (!region) {
    return [];
  }
  return REGION_MAP[region] ?? [];
}

export function isCityInRegion(region: RegionKey, city: string): boolean {
  return REGION_MAP[region].includes(city);
}
