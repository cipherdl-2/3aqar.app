import heroArbin from '../assets/images/hero_arbin_avenue_1797966993153.jpg';
import propApartment from '../assets/images/prop_residential_apartment_1797966994325.jpg';
import propShop from '../assets/images/prop_commercial_shop_1797966994372.jpg';
import propLand from '../assets/images/prop_land_plot_1797966994374.jpg';
import propVilla from '../assets/images/prop_villa_terrace_1797966994800.jpg';
import { PropertyCategory } from '../types';

export const MEDIA = {
  heroArbin,
  propApartment,
  propShop,
  propLand,
  propVilla,
};

export function getCategoryFallbackImage(category: PropertyCategory): string {
  if (category === 'commercial') return propShop;
  if (category === 'land') return propLand;
  return propApartment;
}
