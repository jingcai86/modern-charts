import type { ChartAttributeSpec } from './types';

export const SECTOR_LABEL_ORIENTATION_ATTRIBUTE: ChartAttributeSpec = {
  configPath: 'labelOrientation',
  attrName: 'label-orientation',
  label: 'Sector label orientation',
  category: 'Chart-Specific',
  control: 'select',
  description: 'Changes the direction of text inside sectors. Curved labels follow the arc.',
  defaultValue: 'horizontal',
  options: [
    { label: 'Horizontal', value: 'horizontal' },
    { label: 'Radial (Ray from Center)', value: 'radial' },
    { label: 'Tangential (Along Ring)', value: 'tangential' },
    { label: 'Curved (Follows the Arc)', value: 'curved' }
  ]
};
